import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { parseTerm } from '../src/lib/terminal';

const term = parseTerm(readFileSync('src/terminal/homelab.en.txt', 'utf8'));
const at = (page: Page, p: number) =>
  page.locator('[data-story]').evaluate((e: HTMLElement, p) => scrollTo({ top: e.offsetTop + p * (e.offsetHeight - innerHeight), behavior: 'instant' }), p);
const up = (page: Page) => page.locator('[data-panel][data-on]');

test('without script the story is all there, with kage’s real output', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto('/story/');
  await expect(page.locator('[data-term-row]')).toHaveCount(term.findings.length);
  await expect(page.locator('[data-term-row]').first()).toContainText(term.findings[0].title);
  await expect(page.locator('[data-term-grade]')).toHaveText(term.grade);
  // readers get one static summary, the staged copy is hidden from them
  await expect(page.locator('[data-term-screen]')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('.term .sr li')).toHaveCount(term.findings.length);
  for (const p of await page.locator('[data-panel]').all()) expect(await p.evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
  await page.close();
});

for (const [name, viewport] of [['desktop', { width: 1280, height: 800 }], ['phone', { width: 375, height: 812 }]] as const) {
  test(`${name}: day, night with the open doors lit, and a grade that climbs to A`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/story/');
    await expect(up(page)).toContainText('What does an attacker see');
    await expect(page.locator('[data-sky]')).not.toHaveClass(/night/);
    await at(page, 0.53);
    await expect(up(page)).toContainText('Docker opened it anyway');
    await expect(page.locator('[data-sky]')).toHaveClass(/night/);
    await expect(page.locator('.flat .do[data-lit]')).toHaveCount(4);
    await at(page, 0.69);
    await expect(page.locator('[data-term-row][data-on]')).toHaveCount(term.findings.length);
    await at(page, 0.86);
    await expect(page.locator('.flat .do[data-shut]')).toHaveCount(4);
    await expect(page.locator('[data-st][data-on]')).toContainText('A');
    await expect(page.locator('[data-st][data-on]')).toContainText('100/100');
    await at(page, 0.98);
    await expect(up(page)).toContainText('Now check yours');
    await expect(page.locator('[data-sky]')).not.toHaveClass(/night/);
  });
}

test('tabbing to a link of an act that is off stage brings the act', async ({ page }) => {
  await page.goto('/story/');
  await page.locator('[data-panel]').last().getByRole('link').focus();
  await expect(up(page)).toContainText('Now check yours');
});
