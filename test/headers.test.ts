import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

describe('public/_headers', () => {
  it("repeats the pages' CSP and adds frame-ancestors, so the two cannot drift apart", () => {
    const meta = /const csp = "([^"]+)"/.exec(read('src/layouts/Base.astro'))?.[1];
    expect(meta).toBeTruthy();
    expect(read('public/_headers')).toContain(`Content-Security-Policy: ${meta}; frame-ancestors 'none'\n`);
  });
});
