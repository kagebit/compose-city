// Walks the scroll story and saves a frame at each position (scroll-craft, Step 5), plus the six
// act stills phones use. Run with the preview server up:
//   node scripts/story-shots.mjs [--stills] [--width 1440 --height 900] [--reduced]
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const arg = (name, d) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? d : process.argv[i + 1];
};
const stills = process.argv.includes('--stills');
const reduced = process.argv.includes('--reduced');
const width = Number(arg('--width', stills ? 800 : 1440));
const height = Number(arg('--height', stills ? 1000 : 900));
const out = stills ? 'public/story' : `docs/story-shots/${width}${reduced ? '-reduced' : ''}`;
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/chromium' });
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: reduced ? 'reduce' : 'no-preference' });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(`http://127.0.0.1:4321/${stills ? '?stills' : ''}`);
await page.waitForTimeout(1500);

const positions = stills ? [0.1, 0.24, 0.52, 0.68, 0.86, 0.95] : [0, 0.06, 0.12, 0.2, 0.25, 0.32, 0.4, 0.47, 0.54, 0.62, 0.68, 0.74, 0.8, 0.86, 0.94, 1];
for (const [i, p] of positions.entries()) {
  await page.evaluate((p) => {
    const s = document.querySelector('[data-story]');
    const top = s.getBoundingClientRect().top + scrollY;
    scrollTo(0, top + p * (s.offsetHeight - innerHeight));
  }, p);
  await page.waitForTimeout(stills ? 1200 : 700);
  if (stills) {
    // The still is the city alone: the page draws text, Kage and labels over it on phones too.
    const hide = (v) => page.evaluate((v) => document.querySelectorAll('[data-act], .story-kage, [data-story-overlay]').forEach((e) => (e.style.visibility = v)), v);
    await hide('hidden'); // CSSOM, which the page's CSP allows
    await page.locator('[data-story-stage]').screenshot({ path: `${out}/act-${i + 1}.jpg`, type: 'jpeg', quality: 72 });
    await hide('');
  } else {
    await page.screenshot({ path: `${out}/${String(i).padStart(2, '0')}-p${p.toFixed(2)}.png` });
  }
}
await browser.close();
console.log(`${positions.length} frames → ${out}`, errors.length ? `\nERRORS:\n${errors.join('\n')}` : '(no console errors)');
