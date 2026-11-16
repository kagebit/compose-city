import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseTerm } from '../src/lib/terminal';
import { scan } from '../src/lib/scan';

const read = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8');
const web = scan(read('src/examples/homelab.yml'));

describe.each(['en', 'es'])('hero terminal fixture (%s)', (lang) => {
  const term = parseTerm(read(`src/terminal/homelab.${lang}.txt`));
  it('carries kage’s grade and score, the same the web scan computes', () => {
    expect(term.grade).toBe(web.grade);
    expect(term.score).toBe(`${web.score}/100`);
  });
  it('lists the same rules the web scan finds, in kage’s order', () => {
    const webOrder = web.findings.map((f) => f.ruleID).filter((r, i, a) => a.indexOf(r) === i);
    expect(term.findings.map((f) => f.rule)).toEqual(webOrder);
    expect(term.findings.every((f) => f.title && f.targets && f.why && f.fix)).toBe(true);
  });
  it('names the example, never the machine that recorded it', () => {
    expect(term.header).toMatch(/^kage · homelab · 5 /);
  });
});

describe('the fix board', () => {
  it('never needs more than the 9 scroll timelines the CSS names (--f1 to --f9)', async () => {
    const { fixSteps } = await import('../src/scene/story');
    expect(fixSteps(web.findings).length).toBeLessThanOrEqual(9);
  });
});
