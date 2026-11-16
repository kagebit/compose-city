// Captures the city in Intruder Mode as the still image phones get instead of WebGL.
// Run after a build, with the preview server up: node scripts/poster.mjs
import { chromium } from '@playwright/test';

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/chromium' });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
await page.goto('http://127.0.0.1:4321/');
await page.waitForTimeout(2000);
await page.locator('[data-intruder]').click();
await page.waitForTimeout(1500);
await page.locator('.hud').evaluate((e) => (e.style.visibility = 'hidden'));
await page.locator('[data-city-box]').screenshot({ path: 'public/city-poster.jpg', type: 'jpeg', quality: 78 });
await browser.close();
console.log('poster: public/city-poster.jpg');
