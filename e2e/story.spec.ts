import { expect, test, type Page } from '@playwright/test';

async function scrollStory(page: Page, p: number) {
  await page.evaluate((p) => {
    const s = document.querySelector<HTMLElement>('[data-story]')!;
    const top = s.getBoundingClientRect().top + scrollY;
    scrollTo(0, top + p * (s.offsetHeight - innerHeight));
  }, p);
  await page.waitForTimeout(700);
}

test.describe('scroll story, desktop', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('night falls at the peak and the open doors are tagged', async ({ page }) => {
    await page.goto('/');
    await scrollStory(page, 0.05);
    await expect(page.locator('[data-story]')).not.toHaveAttribute('data-night', '');
    await expect(page.locator('.beat-1')).toHaveAttribute('data-on', '');
    await scrollStory(page, 0.54);
    await expect(page.locator('[data-story]')).toHaveAttribute('data-night', '');
    await expect(page.locator('.beat-3')).toHaveAttribute('data-on', '');
    await expect(page.locator('[data-story-overlay] .tag.open')).toHaveCount(4);
  });

  test('the scan shows kage’s real result for the example', async ({ page }) => {
    await page.goto('/');
    await scrollStory(page, 0.69);
    await expect(page.locator('[data-term-rows] li:not([hidden])')).toHaveCount(9);
    await expect(page.locator('[data-term-grade]')).toHaveText('Grade F · 0/100');
  });

  test('the fix ends on the real grade and day comes back', async ({ page }) => {
    await page.goto('/');
    await scrollStory(page, 0.875);
    await expect(page.locator('[data-fix-grade]')).toHaveText('A');
    await expect(page.locator('[data-fix-score]')).toHaveText('100/100');
    await scrollStory(page, 0.97);
    await expect(page.locator('[data-story]')).not.toHaveAttribute('data-night', '');
    await expect(page.locator('.beat-6')).toHaveAttribute('data-on', '');
  });

  test('reduced motion shows each act whole', async ({ browser }) => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    await page.goto('/');
    await scrollStory(page, 0.15);
    await expect(page.locator('[data-line]:not([data-on])')).toHaveCount(0);
    await page.close();
  });
});

test('phones get still frames, not live WebGL', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto('/');
  await expect(page.locator('[data-story-canvas]')).toBeHidden();
  await scrollStory(page, 0.5);
  await expect(page.locator('[data-still="2"]')).toHaveAttribute('data-on', '');
  await expect(page.locator('[data-still="2"]')).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  expect(overflow).toBe(false);
  await page.close();
});
