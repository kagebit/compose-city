// Compose City must give exactly the results kage gives. The expected values come from kage
// itself: test/kage/cases/expected.json (copied by npm run sync) and test/parity/expected.json
// (recorded from the kagectl binary by scripts/gen-parity.sh).
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { scan } from '../src/lib/scan';

const read = (p: string) => readFileSync(join(__dirname, p), 'utf8');

describe('the three reference examples', () => {
  const { cases } = JSON.parse(read('kage/cases/expected.json'));
  it('has the three cases', () => expect(cases).toHaveLength(3));
  for (const c of cases) {
    it(c.name, () => {
      const r = scan(read(join('kage', c.file)));
      const byRule: Record<string, number> = {};
      for (const f of r.findings) byRule[f.ruleID] = (byRule[f.ruleID] ?? 0) + 1;
      expect(byRule).toEqual(c.by_rule);
      expect([r.score, r.grade]).toEqual([c.score, c.grade]);
    });
  }
});

describe('kagectl binary parity corpus', () => {
  const expected = JSON.parse(read('parity/expected.json'));
  const files = readdirSync(join(__dirname, 'parity')).filter((f) => f.endsWith('.yml'));
  it('covers every fixture', () => expect(files.map((f) => f.replace('.yml', '')).sort()).toEqual(Object.keys(expected).sort()));
  for (const file of files) {
    const want = expected[file.replace('.yml', '')];
    it(file, () => {
      const r = scan(read(join('parity', file)));
      expect(r.findings.map((f) => ({ rule: f.ruleID, service: f.service, allowed: f.allowed }))).toEqual(want.findings);
      expect([r.score, r.grade, r.warnings.length]).toEqual([want.score, want.grade, want.warnings]);
    });
  }
});
