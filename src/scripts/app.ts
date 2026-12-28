// Wires the page: editor → scan → report, fix, share, card and the city. Nothing here talks to a network.
import homelab from '../examples/homelab.yml?raw';
import aiStack from '../examples/ai-stack.yml?raw';
import hardened from '../examples/hardened.yml?raw';
import { scan, type ScanResult } from '../lib/scan';
import { ruleText, type Lang } from '../lib/rules';
import { fixCompose } from '../lib/fix';
import { decodeShare, encodeShare, hasPlainSecrets } from '../lib/share';
import { CARD_H, CARD_W, drawCard } from '../lib/card';
import { doorKey, layoutCity } from '../scene/layout';
import type { City, Anchor } from '../scene/city';
import type { Finding } from '../lib/types';
import { webglAvailable } from '../scene/webgl';

const EXAMPLES: Record<string, string> = { homelab, 'ai-stack': aiStack, hardened };
const SPRITE = '/brand/kage-states.svg';
const SEV: Record<string, string> = { critical: 'CRIT', high: 'HIGH', medium: 'MED', low: 'LOW' };

const root = document.querySelector<HTMLElement>('[data-app]')!;
const T = JSON.parse(root.dataset.t!) as Record<string, string> & { lang: Lang };
const $ = <E extends Element = HTMLElement>(sel: string) => root.querySelector<E>(sel)!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const editor = $<HTMLTextAreaElement>('[data-editor]');
const hero = $('[data-hero]');
const toast = $('[data-toast]');
const fixSubText = $('[data-fix] .fix-sub').textContent ?? '';
let report: ScanResult = scan('');
let fixed = '';
let city: City | null = null;
let intruder = false;

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many.replace('{n}', String(n)));
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text; // always textContent: the file is untrusted
  return e;
};
// Live regions skip a message equal to the previous one (VoiceOver): empty the region, write on
// the next frame, and add a no-break space when the text repeats.
const lastSaid = new WeakMap<Element, string>();
function announce(region: Element, msg: string) {
  region.textContent = '';
  const out = msg === lastSaid.get(region) ? `${msg}\u00a0` : msg;
  lastSaid.set(region, out);
  requestAnimationFrame(() => (region.textContent = out));
}
const say = (msg: string) => announce(toast, msg);

function kageState(): string {
  if (report.error || report.services.length === 0) return 'asleep';
  const open = report.findings.some((f) => f.port && (f.ruleID === 'R1' || f.ruleID === 'R4'));
  if (intruder) return open ? 'alert' : 'safe';
  return ['A', 'B'].includes(report.grade) ? 'safe' : ['C', 'D'].includes(report.grade) ? 'warn' : 'alert';
}

function setKage() {
  const s = kageState();
  const use = $('[data-kage]');
  use.setAttribute('href', `${SPRITE}#kage-${s}`);
  use.parentElement!.setAttribute('data-state', s);
}

function target(f: Finding): string {
  if (f.port) return `${f.service} :${f.port.hostPort || f.port.containerPort}`;
  if (f.vars.key) return `${f.service} ${f.vars.key}`;
  return f.service;
}

function renderReport() {
  const grade = $('[data-grade]');
  grade.textContent = report.grade || '–';
  grade.dataset.g = report.grade;
  $('[data-grade-mini]').textContent = report.grade || '–';
  // Live regions change only when their text does, so a screen reader is not interrupted on every keystroke.
  const setText = (e: HTMLElement, text: string) => e.textContent !== text && (e.textContent = text);
  const errorBox = $('[data-error]');
  errorBox.hidden = !report.error;
  setText(errorBox, report.error ? `${T.error}: ${report.error}` : '');
  editor.setAttribute('aria-invalid', String(!!report.error));

  const open = new Set(report.findings.filter((f) => f.port && (f.ruleID === 'R1' || f.ruleID === 'R4')).map((f) => `${f.service}|${doorKey(f.port!)}`)).size;
  $('[data-score-line]').textContent = report.error ? '' : `${report.score}/100 · ${plural(report.services.length, T.servicesOne, T.servicesMany)}`;
  $('[data-score-sub]').textContent = report.error ? '' : plural(open, T.doorsOne, T.doorsMany);
  setText($('[data-city-summary]'), report.error ? '' : `${T.grade} ${report.grade}. ${plural(report.services.length, T.servicesOne, T.servicesMany)}. ${plural(open, T.doorsOne, T.doorsMany)}.`);

  const list = $('[data-findings]');
  list.replaceChildren();
  const groups = new Map<string, Finding[]>();
  for (const f of report.findings) {
    const g = groups.get(f.ruleID);
    if (g) g.push(f);
    else groups.set(f.ruleID, [f]);
  }
  for (const [id, fs] of groups) {
    const li = el('li');
    li.append(
      el('span', `sev ${fs[0].severity}`, `${SEV[fs[0].severity] ?? fs[0].severity} ${id}`),
      el('span', 'title', ruleText(id, 'title', T.lang, fs[0].vars)),
      el('span', 'targets', fs.map(target).join(' · ')),
      el('span', 'why', ruleText(id, 'why', T.lang, fs[0].vars)),
    );
    list.append(li);
  }
  for (const w of report.services.flatMap((s) => s.unparsed.map((u) => `${s.name} ${u}`))) {
    const li = el('li');
    li.append(el('span', 'sev unread', '?'), el('span', 'title', T.unreadable), el('span', 'targets', w));
    list.append(li);
  }
  if (!report.error && list.children.length === 0) list.append(el('li', 'empty', T.clean));

  const { fixed: out, diff, manual } = report.error ? { fixed: '', diff: [], manual: [] } : fixCompose(editor.value, report);
  fixed = out;
  const pre = $('[data-diff]');
  pre.replaceChildren();
  for (const d of diff) {
    pre.append(el('span', 'svc', `# ${d.service}\n`), el('span', 'del', `- ${d.before}\n`), el('span', 'add', `+ ${d.after}\n`));
  }
  const man = $('[data-manual]');
  man.replaceChildren(...manual.map((m) => el('li', undefined, `${T.fixManual} ${m.service} :${m.port}`)));
  const copy = $<HTMLButtonElement>('[data-copy-fixed]');
  copy.hidden = diff.length === 0;
  $('[data-fix] .fix-sub').textContent = diff.length || manual.length ? fixSubText : T.fixNone;
}

let drawn = '';
function drawCity() {
  const plan = layoutCity(report);
  const note = $('[data-city-note]');
  note.hidden = plan.hidden === 0;
  note.textContent = plan.hidden ? T.hidden.replace('{n}', String(plan.buildings.length)) : '';
  // Rebuild (and replay the rise) only when the city itself changes, not on every keystroke.
  const shape = JSON.stringify(plan);
  if (shape === drawn) return;
  drawn = shape;
  city?.update(plan);
}

function update() {
  report = scan(editor.value);
  renderReport();
  setKage();
  drawCity();
}

let pending = 0;
editor.addEventListener('input', () => {
  clearTimeout(pending);
  pending = window.setTimeout(update, 200);
  for (const b of root.querySelectorAll('[data-example]')) b.setAttribute('aria-pressed', 'false');
});

function load(text: string, example?: string) {
  editor.value = text;
  for (const b of root.querySelectorAll<HTMLElement>('[data-example]')) b.setAttribute('aria-pressed', String(b.dataset.example === example));
  update();
}
for (const b of root.querySelectorAll<HTMLElement>('[data-example]')) {
  b.addEventListener('click', () => load(EXAMPLES[b.dataset.example!], b.dataset.example));
}

// Hero command: copy it, and say so on the button itself.
const copyBtn = $<HTMLButtonElement>('[data-copy]');
const copyLabel = copyBtn.textContent;
let copyReset = 0;
// The announcement lives in its own role=status element, not in the button; empty until a copy.
const copyStatus = $('[data-copy-status]');
function reportCopy(msg: string) {
  clearTimeout(copyReset);
  copyBtn.textContent = msg;
  announce(copyStatus, msg);
  copyReset = window.setTimeout(() => {
    copyBtn.textContent = copyLabel;
    copyStatus.textContent = '';
  }, 1600);
}
copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('[data-copy-src]').textContent ?? '');
    reportCopy(T.copied);
  } catch {
    reportCopy(T.copyFailedShort);
  }
});

// Intruder Mode: the hero goes to night and the city shows what is reachable from outside.
const sw = $<HTMLButtonElement>('[data-intruder]');
sw.addEventListener('click', () => {
  intruder = !intruder;
  sw.setAttribute('aria-pressed', String(intruder));
  if (intruder) hero.dataset.theme = 'night';
  else delete hero.dataset.theme;
  city?.setIntruder(intruder);
  setKage();
});

// Share: the file goes into the URL fragment, which browsers never send to a server.
$('[data-share]').addEventListener('click', async () => {
  update();
  if (hasPlainSecrets(report, editor.value)) return say(T.shareSecret);
  const { hash, ok } = encodeShare(editor.value);
  if (!ok) return say(T.shareLong);
  history.replaceState(null, '', hash);
  try {
    await navigator.clipboard.writeText(location.href);
  } catch {
    /* clipboard can be refused; the link is still in the address bar */
  }
  say(T.shareDone);
});

$('[data-copy-fixed]').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(fixed);
    say(T.copied);
  } catch {
    say(T.copyFailed);
  }
});

$('[data-card]').addEventListener('click', async () => {
  update();
  if (report.error) return;
  const img = new Image();
  img.src = '/brand/kage.svg';
  await Promise.all([img.decode().catch(() => undefined), document.fonts.ready]);
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  drawCard(canvas.getContext('2d')!, report, T.lang, img);
  canvas.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `compose-city-${report.grade || 'card'}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, 'image/png');
});

// Phone simulation (v0.2): closing the door also closes it in the city.
const phone = $('[data-phone]');
function setDoor(closed: boolean) {
  phone.dataset.door = closed ? 'closed' : 'open';
  for (const e of phone.querySelectorAll<HTMLElement>('[data-open]')) e.hidden = closed;
  for (const e of phone.querySelectorAll<HTMLElement>('[data-closed]')) e.hidden = !closed;
  phone.querySelector('[data-phone-kage]')!.setAttribute('href', `${SPRITE}#kage-${closed ? 'safe' : 'alert'}`);
  const pill = phone.querySelector<HTMLElement>('[data-pill]')!;
  pill.dataset.state = closed ? 'safe' : 'alert';
  pill.textContent = closed ? T.stateClosed : T.stateOpen;
  phone.querySelector<HTMLElement>(closed ? '[data-undo]' : '[data-close]')!.focus();
  if (closed) city?.closeDoor('db', 3306);
  else {
    drawn = '';
    drawCity();
  }
}
phone.querySelector('[data-close]')!.addEventListener('click', () => setDoor(true));
phone.querySelector('[data-undo]')!.addEventListener('click', () => setDoor(false));

// The city: desktop only, loaded after the page is usable.
const overlay = $('[data-overlay]');
const kageSvg = $<SVGElement>('.city-kage');
function onFrame(anchors: Anchor[], k: { x: number; y: number; visible: boolean }) {
  overlay.replaceChildren(
    ...anchors
      .filter((a) => a.visible)
      .map((a) => {
        const tag = el('span', `tag ${a.kind === 'service' ? 'service' : a.state}`, a.kind === 'service' ? a.label : `${a.service} ${a.label}`);
        tag.style.left = `${a.x}px`;
        tag.style.top = `${a.y - (a.kind === 'door' ? 8 : 0)}px`;
        return tag;
      }),
  );
  kageSvg.style.left = `${k.x + 52}px`; // beside the building's label, not on it
  kageSvg.style.top = `${Math.max(k.y, 156)}px`; // keep the whole of Kage inside the frame
}

async function startCity() {
  if (!matchMedia('(min-width: 768px)').matches) return;
  const note = $('[data-city-note]');
  if (!webglAvailable()) {
    note.textContent = T.noWebgl;
    note.hidden = false;
    return;
  }
  const { createCity } = await import('../scene/city');
  city = createCity($<HTMLCanvasElement>('[data-city]'), onFrame, { reducedMotion: reduced });
  drawn = '';
  drawCity();
  city.setIntruder(intruder);
}

// The sheets (how, mobile, questions) are native popovers; a #link opens them, from here or from another page.
function openSheet() {
  const s = location.hash.length > 1 ? document.getElementById(location.hash.slice(1)) : null;
  if (s?.hasAttribute('popover')) s.showPopover();
}
for (const s of root.querySelectorAll<HTMLElement>('[popover]')) {
  s.addEventListener('toggle', (e) => {
    // forget the #link on close, so the same link opens the sheet again
    if ((e as ToggleEvent).newState === 'closed' && location.hash === `#${s.id}`) history.replaceState(null, '', location.pathname + location.search);
  });
}
addEventListener('hashchange', openSheet);
openSheet();

const shared = decodeShare(location.hash);
if (shared) load(shared);
else load(homelab, 'homelab');
// The city starts when it is on screen or about to be.
const near = new IntersectionObserver(([e]) => e.isIntersecting && (near.disconnect(), void startCity()), { rootMargin: '100% 0px' });
near.observe(hero);
