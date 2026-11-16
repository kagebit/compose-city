import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fixCompose } from '../src/lib/fix';
import { decodeShare, encodeShare, MAX_SHARE_CHARS } from '../src/lib/share';
import { scan } from '../src/lib/scan';

const example = (n: string) => readFileSync(join(__dirname, 'kage/compose', `${n}.yml`), 'utf8');

describe('fixCompose', () => {
  it('binds every exposed short-syntax port to localhost and rescans clean on R1 and R4', () => {
    const text = example('homelab');
    const { fixed, diff } = fixCompose(text, scan(text));
    const after = scan(fixed);
    expect(after.error).toBeUndefined();
    expect(after.findings.filter((f) => f.ruleID === 'R1' || f.ruleID === 'R4')).toEqual([]);
    expect(diff).toContainEqual({ service: 'db', before: '"3306:3306"', after: '"127.0.0.1:3306:3306"' });
    expect(diff).toHaveLength(4); // db, cache, nextcloud, portainer; proxy 80 and 443 are web ports
  });

  it('keeps everything else byte for byte', () => {
    const text = 'services:\n  db:  # main database\n    image: postgres:16\n    ports:\n      - 5432:5432   # psql\n      - "9000-9001/udp"\n';
    const { fixed } = fixCompose(text, scan(text));
    expect(fixed).toBe('services:\n  db:  # main database\n    image: postgres:16\n    ports:\n      - 127.0.0.1:5432:5432   # psql\n      - "127.0.0.1:9000-9001:9000-9001/udp"\n');
  });

  it('rewrites bracketed and 0.0.0.0 addresses', () => {
    const text = 'services:\n  a:\n    image: x:1\n    ports: ["0.0.0.0:6379:6379", "[::]:8080:80"]\n';
    expect(fixCompose(text, scan(text)).fixed).toContain('["127.0.0.1:6379:6379", "127.0.0.1:8080:80"]');
  });

  it('leaves long syntax alone and says so', () => {
    const text = 'services:\n  a:\n    image: x:1\n    ports:\n      - target: 5432\n        published: 5432\n';
    const { fixed, diff, manual } = fixCompose(text, scan(text));
    expect(fixed).toBe(text);
    expect(diff).toEqual([]);
    expect(manual).toEqual([{ service: 'a', port: 5432 }]);
  });

  it('changes nothing in a clean file', () => {
    const text = example('hardened');
    expect(fixCompose(text, scan(text))).toEqual({ fixed: text, diff: [], manual: [] });
  });
});

describe('share links', () => {
  it.each(['homelab', 'ai-stack', 'hardened'])('round trips %s', (n) => {
    const text = example(n);
    const hash = encodeShare(text);
    expect(hash.ok).toBe(true);
    expect(hash.hash.startsWith('#c=')).toBe(true);
    expect(decodeShare(hash.hash)).toBe(text);
  });
  it('warns instead of producing a very long link', () => {
    const big = 'services:\n' + Array.from({ length: 4000 }, (_, i) => `  s${i}: {image: "img${(i * 7919) % 100003}:v${i}"}`).join('\n');
    const r = encodeShare(big);
    expect(r.ok).toBe(false);
    expect(r.hash.length).toBeGreaterThan(MAX_SHARE_CHARS);
  });
  it.each(['', '#', '#c=', '#c=%%%garbage', '#other=1'])('ignores %s', (h) => expect(decodeShare(h)).toBeNull());
});
