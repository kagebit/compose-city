// The scroll story: the scroll position is the only clock. Desktop drives a live city; phones
// cross-fade still frames rendered from the same city (public/story/act-N.jpg).
import homelab from '../examples/homelab.yml?raw';
import { scan } from '../lib/scan';
import { ruleText, type Lang } from '../lib/rules';
import { layoutCity } from '../scene/layout';
import { fixSteps, storyAt, type StoryFrame } from '../scene/story';
import type { Anchor, City } from '../scene/city';
import type { Finding } from '../lib/types';

const SPRITE = '/brand/kage-states.svg';
const SEV: Record<string, string> = { critical: 'CRIT', high: 'HIGH', medium: 'MED', low: 'LOW' };

export function startStory(T: Record<string, string> & { lang: Lang }) {
  const found = document.querySelector<HTMLElement>('[data-story]');
  if (!found) return;
  const section: HTMLElement = found;
  const $ = <E extends Element = HTMLElement>(sel: string) => section.querySelector<E>(sel)!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desktop = matchMedia('(min-width: 768px)').matches;
  const ruleNames = JSON.parse(T.ruleNames) as Record<string, string>;

  // Everything shown is kage's real result on the homelab example.
  const report = scan(homelab);
  const plan = layoutCity(report);
  const openDoors = plan.buildings.flatMap((b) => b.doors).filter((d) => d.state === 'open').length;
  const steps = fixSteps(report.findings);
  const groups = new Map<string, Finding[]>();
  for (const f of report.findings) {
    const g = groups.get(f.ruleID);
    if (g) g.push(f);
    else groups.set(f.ruleID, [f]);
  }
  // ?stills renders the phone frames: the city centred, since phones lay the text over it.
  const ctx = { openDoors, rows: groups.size, steps: steps.length, focus: 'db', centered: new URLSearchParams(location.search).has('stills') };

  // Static parts, built once: terminal rows and the fix checklist (hidden until scrolled to).
  const rowsEl = $('[data-term-rows]');
  for (const [id, fs] of groups) {
    const li = document.createElement('li');
    li.className = fs[0].severity;
    li.hidden = true;
    const target = fs.map((f) => (f.port ? `${f.service} :${f.port.hostPort || f.port.containerPort}` : f.vars.key ? f.service : f.service)).filter((v, i, a) => a.indexOf(v) === i);
    for (const text of [SEV[fs[0].severity], id, `${ruleText(id, 'title', T.lang)} · ${target.slice(0, 3).join(', ')}${target.length > 3 ? '…' : ''}`]) {
      const span = document.createElement('span');
      span.textContent = text;
      li.append(span);
    }
    rowsEl.append(li);
  }
  const stepsEl = $('[data-fix-steps]');
  for (const s of steps) {
    const li = document.createElement('li');
    li.textContent = s.rules.map((r) => ruleNames[r] ?? r).join(' · ');
    stepsEl.append(li);
  }

  const acts = section.querySelectorAll<HTMLElement>('[data-act]');
  const ufwLines = section.querySelectorAll<HTMLElement>('[data-line]');
  const stills = section.querySelectorAll<HTMLElement>('[data-still]');
  const kageUse = $('[data-story-kage]');
  const kageSvg = $<SVGElement>('.story-kage');
  const overlay = $('[data-story-overlay]');
  let city: City | null = null;
  let last: StoryFrame | null = null;

  function apply(f: StoryFrame, p: number) {
    if (!last || last.act !== f.act) {
      acts.forEach((a, i) => a.toggleAttribute('data-on', i === f.act));
      stills.forEach((s, i) => s.toggleAttribute('data-on', i === f.act));
    }
    // UFW lines assemble one by one through the second act.
    const local = f.act === 1 ? Math.min(1, (p - 0.14) / 0.08) : f.act > 1 ? 1 : 0;
    ufwLines.forEach((l, i) => l.toggleAttribute('data-on', reduced || local * ufwLines.length > i));
    rowsEl.querySelectorAll('li').forEach((li, i) => (li.hidden = i >= (f.act > 3 ? Infinity : f.rows)));
    $('[data-term-grade]').textContent = f.rows >= ctx.rows || f.act > 3 ? `${T.grade} ${report.grade} · ${report.score}/100` : '';
    stepsEl.querySelectorAll('li').forEach((li, i) => li.toggleAttribute('data-done', i < f.step));
    const g = f.step === 0 ? { grade: report.grade, score: report.score } : steps[f.step - 1];
    $('[data-fix-grade]').textContent = g.grade;
    $('[data-fix-score]').textContent = `${g.score}/100`;
    section.toggleAttribute('data-night', f.drive.night > 0.5);
    if (!last || last.kage !== f.kage) {
      kageUse.setAttribute('href', `${SPRITE}#kage-${f.kage}`);
      kageSvg.dataset.state = f.kage;
    }
    city?.drive(f.drive);
    last = f;
  }

  function onFrame(anchors: Anchor[], k: { x: number; y: number }) {
    overlay.replaceChildren(
      ...anchors
        .filter((a) => a.visible)
        .map((a) => {
          const tag = document.createElement('span');
          tag.className = `tag ${a.kind === 'service' ? 'service' : a.state}`;
          tag.textContent = a.kind === 'service' ? a.label : `${a.service} ${a.label}`;
          tag.style.left = `${a.x}px`;
          tag.style.top = `${a.y - (a.kind === 'door' ? 8 : 0)}px`;
          return tag;
        }),
    );
    kageSvg.style.left = `${k.x + 56}px`;
    kageSvg.style.top = `${Math.max(k.y, 140)}px`;
  }

  // Scroll → progress. A little smoothing on desktop so the camera glides; none under reduced motion.
  let target = 0;
  let current = 0;
  let raf = 0;
  const progress = () => {
    const r = section.getBoundingClientRect();
    return Math.min(Math.max(-r.top / (r.height - innerHeight), 0), 1);
  };
  const tick = () => {
    raf = 0;
    current = reduced || !desktop ? target : current + (target - current) * 0.2;
    if (Math.abs(target - current) < 0.0005) current = target;
    apply(storyAt(current, ctx, reduced), current);
    if (current !== target) raf = requestAnimationFrame(tick);
  };
  const onScroll = () => {
    target = progress();
    if (!raf) raf = requestAnimationFrame(tick);
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  if (desktop) {
    void import('../scene/city').then(({ createCity }) => {
      try {
        city = createCity($<HTMLCanvasElement>('[data-story-canvas]'), onFrame, { reducedMotion: reduced });
      } catch {
        section.classList.add('no-webgl'); // falls back to the still frames
        return;
      }
      city.update(plan);
      city.drive(storyAt(current, ctx, reduced).drive);
    });
  }
}
