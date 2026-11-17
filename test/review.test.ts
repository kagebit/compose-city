// Regression tests for the v1 code review.
import { describe, expect, it } from 'vitest';
import { compressToEncodedURIComponent } from 'lz-string';
import { parseCompose } from '../src/lib/compose';
import { fixCompose } from '../src/lib/fix';
import { decodeShare, hasPlainSecrets } from '../src/lib/share';
import { scan } from '../src/lib/scan';
import { layoutCity, MAX_BUILDINGS } from '../src/scene/layout';

describe('size limit counts bytes, like kage', () => {
  it('refuses 1.2 MB of UTF-8 that is only 400k characters', () => {
    const text = 'services:\n  a:\n    image: x:1\n#' + '€'.repeat(400_000);
    expect(parseCompose(text).error).toMatch(/larger than/);
  });
});

describe('numeric short-syntax ports', () => {
  it('are fixed in place and quoted', () => {
    const text = 'services:\n  a:\n    image: x:1\n    ports:\n      - 6379\n      - 3306:3306\n';
    const r = scan(text);
    const { fixed, manual } = fixCompose(text, r);
    expect(manual).toEqual([]);
    expect(fixed).toContain('- "127.0.0.1:6379:6379"');
    expect(scan(fixed).findings.filter((f) => f.port)).toEqual([]);
  });
});

describe('share links', () => {
  it('refuse a link whose payload is too long to be one we made', () => {
    expect(decodeShare('#c=' + 'A'.repeat(9000))).toBeNull();
  });
  it('refuse a link that expands past the 1 MiB compose limit', () => {
    const bomb = compressToEncodedURIComponent('a'.repeat(2_000_000));
    expect(bomb.length).toBeLessThan(8000);
    expect(decodeShare('#c=' + bomb)).toBeNull();
  });
  it('detect plain-text secrets so the page can refuse to put them in a URL', () => {
    expect(hasPlainSecrets(scan('services:\n  a:\n    image: x:1\n    environment: [DB_PASSWORD=hunter2]\n'))).toBe(true);
    // block list: inside a flow list "{" would make the file invalid YAML
    expect(hasPlainSecrets(scan('services:\n  a:\n    image: x:1\n    environment:\n      - DB_PASSWORD=${DB_PASSWORD}\n'))).toBe(false);
  });
  it('refuses a link for a broken file or a credential the rules do not name', () => {
    const t = (yml: string) => hasPlainSecrets(scan(yml), yml);
    expect(t('POSTGRES_PASSWORD=hunter2\n')).toBe(true); // not YAML at all
    expect(t('services:\n  a:\n    image: x:1\n    environment: [DATABASE_URL=postgres://u:pass@db/x]\n')).toBe(true);
    expect(t('services:\n  a:\n    image: x:1\n    command: ["--api-key=abc123def"]\n')).toBe(true);
    expect(t('services:\n  a:\n    image: x:1\n    environment:\n      - DB_PASS=${DB_PASS}\n')).toBe(false);
    expect(t('services:\n  web:\n    image: nginx:1.27\n    ports: ["8080:80"]\n')).toBe(false);
  });
});

describe('city layout', () => {
  it('caps the number of buildings and says how many are left out', () => {
    const text = 'services:\n' + Array.from({ length: MAX_BUILDINGS + 15 }, (_, i) => `  s${i}: {image: "a:1"}`).join('\n');
    const plan = layoutCity(scan(text));
    expect(plan.buildings).toHaveLength(MAX_BUILDINGS);
    expect(plan.hidden).toBe(15);
  });
  it('keys doors on address and protocol, not just the port numbers', () => {
    const plan = layoutCity(scan('services:\n  a:\n    image: x:1\n    ports: ["3306:3306", "127.0.0.1:3306:3306/udp", "53:53/tcp", "53:53/udp"]\n'));
    expect(plan.buildings[0].doors.map((d) => d.state)).toEqual(['open', 'bound', 'open', 'open']);
  });
  it('stays fast on a large legal file', () => {
    const text = 'services:\n' + Array.from({ length: 10_000 }, (_, i) => `  s${i}: {image: "a:1"}`).join('\n');
    const r = scan(text);
    const t0 = performance.now();
    layoutCity(r);
    expect(performance.now() - t0).toBeLessThan(300);
  });
});
