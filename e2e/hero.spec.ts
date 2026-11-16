import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { parseTerm } from '../src/lib/terminal';

const term = parseTerm(readFileSync('src/terminal/homelab.en.txt', 'utf8'));

test('the hero terminal shows kage’s real output before any animation', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto('/');
  const rows = page.locator('[data-term-row]');
  await expect(rows).toHaveCount(term.findings.length);
  await expect(rows.first()).toContainText(term.findings[0].title);
  await expect(page.locator('[data-term-grade]')).toHaveText(term.grade);
  // readers get one static summary, the animated copy is hidden from them
  await expect(page.locator('[data-term-screen]')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('.term .sr li')).toHaveCount(term.findings.length);
  await page.close();
});

test('reduced motion: the terminal is the finished result, with no controls', async ({ browser }) => {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('[data-term]')).not.toHaveAttribute('data-motion', '');
  await expect(page.locator('[data-term-replay]')).toBeHidden();
  expect(await page.locator('[data-term-row]').last().evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
  await page.close();
});

test('the terminal animation can be paused and replayed', async ({ page }) => {
  await page.goto('/');
  const pause = page.locator('[data-term-pause]');
  await expect(pause).toBeVisible();
  await pause.click();
  await expect(page.locator('[data-term]')).toHaveAttribute('data-paused', '');
  await expect(pause).toHaveText('Play');
  const running = await page.locator('[data-term]').evaluate((e) => e.getAnimations({ subtree: true }).filter((a) => !(a instanceof CSSTransition) && a.playState === 'running').length);
  expect(running).toBe(0);
  await page.locator('[data-term-replay]').click();
  await expect(page.locator('[data-term]')).not.toHaveAttribute('data-paused', '');
  await expect(pause).toHaveText('Pause');
});

test('without scroll-driven animations the fixes and the board show the final state', async ({ page }) => {
  // Make every @supports (animation-timeline …) block false, as in a browser without them.
  await page.route('**/*.css', async (route) => {
    const res = await route.fetch();
    const css = (await res.text()).replaceAll('animation-timeline:', 'animation-timeline-unsupported:');
    await route.fulfill({ response: res, body: css });
  });
  await page.goto('/');
  await page.locator('.fixes li').first().scrollIntoViewIfNeeded();
  const last = page.locator('.board .st').last();
  await expect(last).toBeVisible();
  expect(await last.evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
  await expect(last.locator('.st-big')).toHaveText('A');
  await expect(last.locator('.st-score')).toHaveText('100/100');
});
