import { readFileSync, mkdirSync } from 'node:fs';
import { expect, test, type Page, type Request } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const MARKER = 'kagebit-marker-7f3a9c';
const pasted = `services:\n  db:\n    image: postgres:16\n    ports: ["5432:5432"]\n    environment:\n      - POSTGRES_PASSWORD=${MARKER}\n`;

/** Puts the scroll at p (0 to 1) of the story. */
const scrollStory = (page: Page, p: number) =>
  page.locator('[data-story]').evaluate((e: HTMLElement, p) => scrollTo({ top: e.offsetTop + p * (e.offsetHeight - innerHeight), behavior: 'instant' }), p);

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

test('the compose file never leaves the browser', async ({ page, baseURL }) => {
  const requests: Request[] = [];
  page.on('request', (r) => requests.push(r));
  await page.goto('/');
  await page.locator('[data-editor]').fill(pasted);
  await expect(page.locator('[data-grade]')).not.toHaveText('–');
  await page.locator('[data-intruder]').click();
  await page.locator('[data-share]').click(); // refused: the file holds a secret
  const download = page.waitForEvent('download');
  await page.locator('[data-card]').click();
  await download;
  for (const ex of ['ai-stack', 'homelab', 'hardened']) await page.locator(`[data-example="${ex}"]`).click();
  await page.waitForTimeout(500);

  expect(requests.length).toBeGreaterThan(0);
  for (const r of requests) {
    const url = r.url();
    expect(url.startsWith(baseURL!) || url.startsWith('blob:') || url.startsWith('data:'), url).toBe(true);
    expect(r.method()).toBe('GET');
    expect(url).not.toContain(MARKER);
    expect(r.postData() ?? '').not.toContain(MARKER);
  }
  // A safe file goes into the fragment, which is never sent.
  await page.locator('[data-share]').click();
  expect(page.url()).toContain('#c=');
  expect(requests.some((r) => r.url().includes('#'))).toBe(false);
});

test('a strict content security policy is in the page', async ({ page }) => {
  await page.goto('/');
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(csp).toContain("connect-src 'none'");
  expect(csp).toContain("script-src 'self'");
  expect(csp).not.toContain('unsafe');
});

test('grades match kage for the three examples', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  for (const [ex, grade] of [['homelab', 'F'], ['ai-stack', 'F'], ['hardened', 'A']]) {
    await page.locator(`[data-example="${ex}"]`).click();
    await expect(page.locator('[data-grade]')).toHaveText(grade);
    await expect(page.locator('[data-grade-mini]')).toHaveText(grade);
  }
  await expect(page.locator('[data-findings]')).toContainText('Every door is closed');
  expect(errors).toEqual([]);
});

test('the fix binds exposed ports to localhost', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-diff]')).toContainText('+ "127.0.0.1:3306:3306"');
  await expect(page.locator('[data-copy-fixed]')).toBeVisible();
});

test('a file with a plain-text secret is not put in a link', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-editor]').fill(pasted);
  await page.locator('[data-share]').click();
  await expect(page.locator('[data-toast]')).toContainText('not put in a link');
  expect(page.url()).not.toContain('#c=');
});

test('a share link reopens the same file', async ({ page, context }) => {
  await page.goto('/');
  const safe = pasted.replace(MARKER, '${POSTGRES_PASSWORD}');
  await page.locator('[data-editor]').fill(safe);
  await page.locator('[data-share]').click();
  const url = page.url();
  const other = await context.newPage();
  await other.goto(url);
  await expect(other.locator('[data-editor]')).toHaveValue(safe);
  await expect(other.locator('[data-grade]')).toHaveText(await page.locator('[data-grade]').innerText());
});

test('the card is a 1200×630 PNG', async ({ page }) => {
  await page.goto('/');
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-card]').click()]);
  const png = readFileSync((await download.path())!);
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
});

test('a broken file shows a calm error without quoting it', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-editor]').fill(`DB_PASSWORD=${MARKER}\n`);
  await expect(page.locator('[data-error]')).toBeVisible();
  await expect(page.locator('[data-error]')).not.toContainText(MARKER);
  await expect(page.locator('[data-editor]')).toHaveAttribute('aria-invalid', 'true');
});

test('intruder mode and the phone are usable from the keyboard', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-intruder]').scrollIntoViewIfNeeded();
  await page.locator('[data-intruder]').focus();
  await page.keyboard.press('Space');
  await expect(page.locator('[data-intruder]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-hero]')).toHaveAttribute('data-theme', 'night');
  await page.getByRole('link', { name: /Mobile app/ }).focus();
  await page.keyboard.press('Enter');
  await page.locator('[data-close]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-pill]')).toHaveText('Safe');
  await expect(page.locator('[data-undo]')).toBeFocused();
});

test('mobile gets the landing and the check, not the 3D city', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.goto('/');
  await expect(page.locator('[data-city]')).toBeHidden();
  await expect(page.locator('.desktop-note')).toBeVisible();
  await expect(page.locator('[data-grade]')).toHaveText('F');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
  await page.close();
});

test('reduced motion: no transitions, and each act arrives finished', async ({ browser }) => {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.goto('/story/');
  // no movement anywhere: each act of the story is simply there when its part of the page is reached
  for (const sel of ['.panel', '.rows li', '.fixes li']) expect(await page.locator(sel).first().evaluate((e) => getComputedStyle(e).transitionDuration), sel).toBe('0s');
  await scrollStory(page, 0.6);
  await expect(page.locator('[data-term-row]:not([data-on])')).toHaveCount(0);
  await page.close();
});

for (const path of ['/', '/es/']) {
  test(`no serious accessibility violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForTimeout(800);
    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
  });
}

test('screenshots at 375, 768, 1280 and 1920', async ({ browser }) => {
  mkdirSync('docs/screenshots', { recursive: true });
  for (const width of [375, 768, 1280, 1920]) {
    for (const lang of ['', 'es/']) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const errors = watchErrors(page);
      await page.goto('/' + lang);
      await page.waitForTimeout(2200);
      await page.screenshot({ path: `docs/screenshots/${width}${lang ? '-es' : ''}.png`, fullPage: true });
      expect(errors).toEqual([]);
      await page.close();
    }
  }
});

test('landmarks: one main, the footer outside it, and the skip link lands in main', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('main')).toHaveCount(1);
  await expect(page.locator('main#main')).toHaveCount(1);
  await expect(page.locator('main footer')).toHaveCount(0);
  await expect(page.locator('body > footer, footer:not(main footer)')).not.toHaveCount(0);
});

test('the command and the fix diff can be reached with the keyboard', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#cmd')).toHaveAttribute('tabindex', '0');
  await expect(page.locator('[data-diff]')).toHaveAttribute('tabindex', '0');
});

test('copying the command is announced, also the second time', async ({ browser }) => {
  const ctx = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage();
  await page.goto('/#how');
  const status = page.locator('[data-copy-status]');
  await page.locator('[data-copy]').click();
  await expect(status).not.toHaveText('');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('kagectl scan -f docker-compose.yml');
  const first = await status.textContent();
  await page.locator('[data-copy]').click();
  await expect(status).not.toHaveText(first ?? '');
  await ctx.close();
});

test('desktop never downloads the phone still of the city', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => r.url().includes('city-poster') && asked.push(r.url()));
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.locator('#demo').scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  expect(asked).toEqual([]);
});

test('an unknown address answers 404 with its own page, in both languages', async ({ page }) => {
  const res = await page.goto('/no-such-page');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ir a Compose City' })).toHaveAttribute('href', '/es/');
});

test('the home page is one screen and the sheets open from the header', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  const box = (await page.locator('#demo').boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(721);
  for (const [name, id] of [['How it works', 'how'], ['FAQ', 'faq'], [/Mobile app/, 'mobile'], ['How it works', 'how']] as const) {
    await page.locator('header').getByRole('link', { name }).click();
    await expect(page.locator(`#${id}`)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator(`#${id}`)).toBeHidden();
  }
  await page.locator('header').getByRole('link', { name: 'The story' }).click();
  await expect(page.locator('[data-story]')).toBeVisible();
});
