import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The site must not pin a kage version in its copy: it went stale once ("Pre-release v0.1" while kage
// was at v0.5.0). The pill and the install notes say "pre-release" without a number.
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

describe('version copy', () => {
  it.each(['src/i18n.ts', 'src/layouts/Base.astro'])('%s names no kage version', (file) => {
    expect(read(file)).not.toMatch(/\bv0\.\d+/);
  });
  it('keeps the pre-release pill in both languages', () => {
    const base = read('src/layouts/Base.astro');
    expect(base).toContain("pre: 'Pre-release'");
    expect(base).toContain("pre: 'Pre-lanzamiento'");
  });
});
