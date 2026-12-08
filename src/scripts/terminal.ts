// Hero terminal: the page ships kage's finished output (the poster frame). When the terminal is on
// screen and motion is allowed, this replays how it got there with the Web Animations API:
// the command is typed, the grade lands, the findings come in, Kage wakes up and gets alarmed.
// Everything is scheduled up front as animations, so Pause and Play are just pause() and play().
const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';
const HOLD = 6000; // pause on the result before the one automatic repeat
const MAX_RUNS = 2; // the first play plus one repeat; after that only Replay starts it

export function startTerminal() {
  const root = document.querySelector<HTMLElement>('[data-term]');
  if (!root || matchMedia('(prefers-reduced-motion: reduce)').matches || !('animate' in root)) return;
  const screen = root.querySelector<HTMLElement>('[data-term-screen]')!;
  const cmd = root.querySelector<HTMLElement>('[data-term-cmd]')!;
  const pauseBtn = root.querySelector<HTMLButtonElement>('[data-term-pause]')!;
  const replayBtn = root.querySelector<HTMLButtonElement>('[data-term-replay]')!;
  const kages = [...document.querySelectorAll<SVGElement>('[data-hero-kage]')];
  const kageWrap = document.querySelector<HTMLElement>('[data-hero-kage-wrap]')!;
  const [lblPause, lblPlay] = [pauseBtn.dataset.pause!, pauseBtn.dataset.play!];

  // Split the command into one span per character once; the text stays the same for readers.
  const text = cmd.textContent ?? '';
  cmd.replaceChildren(...[...text].map((ch) => Object.assign(document.createElement('span'), { textContent: ch })));
  const chars = [...cmd.children] as HTMLElement[];

  let anims: Animation[] = [];
  let runs = 0;
  let userPaused = false;
  let visible = false;
  let repeatTimer = 0;
  let waiting = false; // finished a run and holding before the repeat

  const add = (a: Animation) => (anims.push(a), a);
  const appear = (el: Element, delay: number, from: Keyframe = { opacity: 0, transform: 'translateY(6px)' }, duration = 260) =>
    add(el.animate([from, { opacity: 1, transform: 'none' }], { duration, delay, easing: EASE, fill: 'backwards' }));
  // Holds an opacity for a time window only; outside it the element is back to its poster state.
  const hold = (el: Element, opacity: number, from: number, to: number) =>
    add(el.animate([{ opacity }, { opacity }], { duration: to - from, delay: from }));

  function play() {
    clearTimeout(repeatTimer);
    waiting = false;
    anims.forEach((a) => a.cancel());
    anims = [];
    runs++;
    root!.dataset.playing = '';
    let t = 500;
    // Kage: asleep while the prompt waits, awake when the command runs, alarmed by the first CRIT.
    const [asleep, neutral, alert] = ['asleep', 'neutral', 'alert'].map((s) => kages.find((k) => k.dataset.heroKage === s)!);
    const typeEnd = t + chars.length * 55;
    const gradeAt = typeEnd + 700;
    const rowsAt = gradeAt + 900;
    // The poster shows only the alarmed Kage; the others are opacity 0 in CSS.
    hold(asleep, 1, 0, t);
    hold(neutral, 1, t, rowsAt);
    hold(alert, 0, 0, rowsAt);
    add(kageWrap.animate([{ transform: 'none' }, { transform: 'translateY(-22px) rotate(-5deg)' }, { transform: 'translateY(0) rotate(2deg)' }, { transform: 'none' }], { duration: 560, delay: rowsAt, easing: EASE }));
    // The prompt: each character appears in turn, a little uneven, like typing.
    chars.forEach((c, i) => add(c.animate([{ opacity: 0 }, { opacity: 0, offset: 0 }, { opacity: 1 }], { duration: 1, delay: t + i * 55 + ((i * 37) % 23), fill: 'backwards' })));
    t = typeEnd + 380;
    // A scan line passes once over the window while the result comes in.
    add(screen.querySelector('[data-term-beam]')!.animate([{ transform: 'translateY(-100%)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: 'translateY(260%)', opacity: 0 }], { duration: 900, delay: t, easing: 'ease-in-out', fill: 'backwards' }));
    screen.querySelectorAll('[data-term-head]').forEach((el, i) => appear(el, t + 300 + i * 120));
    const grade = screen.querySelector('[data-term-grade]')!;
    appear(grade, gradeAt, { opacity: 0, transform: 'scale(2.4) rotate(-10deg)', filter: 'blur(4px)' }, 480);
    add(grade.animate([{ boxShadow: '0 0 0 0 rgb(255 90 78 / 0.7)' }, { boxShadow: '0 0 0 16px rgb(255 90 78 / 0)' }], { duration: 900, delay: gradeAt + 420 }));
    const rows = screen.querySelectorAll('[data-term-row]');
    rows.forEach((row, i) => {
      const d = rowsAt + 300 + i * (i < 3 ? 240 : 150);
      appear(row, d);
      add(row.querySelector('.sev')!.animate([{ backgroundColor: 'currentColor', color: '#0B0B10' }, { backgroundColor: 'transparent' }], { duration: 700, delay: d + 120, easing: 'ease-out' }));
    });
    const end = rowsAt + 300 + 3 * 240 + (rows.length - 3) * 150 + 400;
    appear(screen.querySelector('[data-term-prompt]')!, end);
    Promise.all(anims.map((a) => a.finished)).then(done, () => {});
    if (!visible || userPaused) pauseAll();
  }

  function done() {
    delete root!.dataset.playing;
    if (runs < MAX_RUNS && !userPaused) {
      waiting = true;
      scheduleRepeat();
    } else setPauseUI(false, true);
  }
  function scheduleRepeat() {
    clearTimeout(repeatTimer);
    repeatTimer = window.setTimeout(() => {
      waiting = false;
      play();
    }, HOLD);
  }
  const pauseAll = () => anims.forEach((a) => a.playState === 'running' && a.pause());
  const resumeAll = () => anims.forEach((a) => a.playState === 'paused' && a.play());
  function setPauseUI(paused: boolean, finished = false) {
    root!.toggleAttribute('data-paused', paused);
    pauseBtn.textContent = paused ? lblPlay : lblPause;
    if (finished && document.activeElement === pauseBtn) replayBtn.focus();
    pauseBtn.hidden = finished;
  }

  pauseBtn.addEventListener('click', () => {
    userPaused = !userPaused;
    setPauseUI(userPaused);
    clearTimeout(repeatTimer);
    if (userPaused) pauseAll();
    else if (anims.some((a) => a.playState === 'paused')) resumeAll();
    else if (waiting) scheduleRepeat();
    else play();
  });
  replayBtn.addEventListener('click', () => {
    userPaused = false;
    runs = 0;
    setPauseUI(false);
    play();
  });

  // Only plays while on screen; leaving pauses it where it is, coming back resumes.
  new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    if (!visible) return pauseAll(), clearTimeout(repeatTimer);
    if (userPaused) return;
    if (!anims.length) play();
    else if (waiting) scheduleRepeat();
    else resumeAll();
  }, { threshold: 0.4 }).observe(screen);

  root.dataset.motion = '';
  setPauseUI(false);
}
