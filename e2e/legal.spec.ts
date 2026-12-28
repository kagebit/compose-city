// Policy pages and the shared footer (src/kit): every page in both languages, on the built site.
import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { LEGAL_PAGES, legalPath, otherLang } from '../src/kit/legal';

const paths = (['en', 'es'] as const).flatMap((lang) => LEGAL_PAGES.map((p) => ({ lang, page: p, path: legalPath(lang, p) })));

for (const { lang, page, path } of paths) {
  test(`${path}: no serious accessibility violations, CSP in place, no console errors`, async ({ page: tab }) => {
    const errors: string[] = [];
    tab.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    tab.on('pageerror', (e) => errors.push(e.message));
    await tab.goto(path);
    await expect(tab.locator('html')).toHaveAttribute('lang', lang);
    await expect(tab.locator('main h1')).toHaveCount(1);
    await expect(tab.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveCount(1);
    await expect(tab.locator('main footer')).toHaveCount(0);
    const [, alt] = otherLang(lang, page);
    await expect(tab.locator(`main a[href="${alt}"]`)).toHaveCount(1);
    const results = await new AxeBuilder({ page: tab }).analyze();
    const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

for (const home of ['/', '/es/']) {
  test(`footer on ${home}: three columns, internal links resolve, external ones only to our own sites`, async ({ page, request }) => {
    await page.goto(home);
    const footer = page.locator('footer.kit-foot');
    await expect(footer.locator('nav > div')).toHaveCount(3);
    const axe = await new AxeBuilder({ page }).include('footer.kit-foot').analyze();
    expect(axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
    const hrefs = await footer.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''));
    for (const href of hrefs) {
      if (/^https?:/.test(href)) expect(href, href).toMatch(/^https:\/\/kagebit-[a-z]+\.pages\.dev/);
      else expect((await request.get(href.split('#')[0])).status(), href).toBe(200);
    }
  });
}
