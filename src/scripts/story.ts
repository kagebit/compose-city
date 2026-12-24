// Applies scene/story.ts to the page: scroll position in, city and words out. One frame per scroll event at most.
import { ACTS, storyAt } from '../scene/story';
import type { Anchor, City } from '../scene/city';

const INTRO = 1600; // the city rises once, on arrival; after that the scroll is the clock

export function startStory(loadCity: (() => Promise<typeof import('../scene/city')>) | null, plan: Parameters<City['update']>[0]) {
  const root = document.querySelector<HTMLElement>('[data-story]')!;
  const sky = root.querySelector<HTMLElement>('[data-sky]')!;
  const all = <E extends Element = HTMLElement>(s: string) => [...root.querySelectorAll<E>(s)];
  const panels = all('[data-panel]');
  const rows = all('[data-term-row]');
  const fixes = all('[data-fix-step]');
  const boards = all('[data-st]');
  const hours = all('[data-hour]');
  const doors = all<SVGElement>('.flat [data-door]');
  const names = root.querySelector<HTMLElement>('[data-story-names]')!;
  const kage = root.querySelector<SVGElement>('.story-kage')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ctx = { openDoors: Number(root.dataset.open), rows: rows.length, steps: fixes.length, focus: root.dataset.focus! };
  let city: City | null = null;
  let introAt = -1;
  let queued = false;
  let named = false;

  const room = () => root.offsetHeight - sky.offsetHeight;
  const progress = () => Math.min(Math.max((scrollY - root.offsetTop) / Math.max(room(), 1), 0), 1);
  const on = (els: Element[], test: (i: number) => boolean) => els.forEach((e, i) => e.toggleAttribute('data-on', test(i)));

  function render(now = performance.now()) {
    queued = false;
    const f = storyAt(progress(), ctx, reduced);
    const intro = introAt < 0 || reduced ? 1 : Math.min((now - introAt) / INTRO, 1);
    sky.classList.toggle('night', f.drive.night > 0.5);
    sky.classList.toggle('small', f.act === 3 || f.act === 4);
    on(panels, (i) => i === f.panel);
    on(hours, (i) => i <= f.act);
    on(rows, (i) => i < f.rows);
    on(fixes, (i) => i < f.step);
    on(boards, (i) => i === f.step);
    for (const d of doors) {
      const i = Number(d.dataset.door);
      d.toggleAttribute('data-shut', i < f.drive.closed);
      d.toggleAttribute('data-lit', i >= f.drive.closed && f.drive.lit - i >= 0.5);
    }
    if (kage.dataset.state !== f.kage) {
      kage.dataset.state = f.kage;
      kage.firstElementChild!.setAttribute('href', `/brand/kage-states.svg#kage-${f.kage}`);
    }
    named = f.drive.labels;
    city?.drive({ ...f.drive, build: f.drive.build * intro });
    if (intro < 1) queue();
  }
  function queue() {
    if (!queued) (queued = true), requestAnimationFrame(render);
  }

  function onFrame(anchors: Anchor[], k: { x: number; y: number }) {
    names.replaceChildren(
      ...anchors.filter((a) => a.visible).map((a) => {
        const tag = document.createElement('span');
        tag.className = `tag ${a.kind === 'service' ? 'service' : a.state}`;
        tag.textContent = a.kind === 'service' ? a.label : `${a.service} ${a.label}`;
        tag.style.left = `${a.x}px`;
        tag.style.top = `${a.y + (a.kind === 'door' ? 72 : 0)}px`; // a door's name lies in its own light
        return tag;
      }),
    );
    kage.style.left = `${k.x}px`;
    kage.style.top = `${Math.max(k.y - (named ? 26 : 0), 150)}px`; // on the roof, or on its name
  }

  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  // Tabbing into an act that is off stage brings its scroll position with it.
  root.addEventListener('focusin', (e) => {
    const i = panels.findIndex((p) => p.contains(e.target as Node));
    if (i < 0 || panels[i].hasAttribute('data-on')) return;
    scrollTo({ top: root.offsetTop + ((ACTS[i].from + ACTS[i].to) / 2) * room(), behavior: 'instant' });
  });
  render();

  void loadCity?.().then(({ createCity }) => {
    city = createCity(root.querySelector<HTMLCanvasElement>('[data-story-city]')!, onFrame, { reducedMotion: reduced, stone: true });
    sky.classList.add('live');
    if (progress() < 0.1) introAt = performance.now();
    render();
    city.update(plan);
  });
}
