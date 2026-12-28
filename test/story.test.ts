import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ACTS, fixSteps, storyAt } from '../src/scene/story';
import { scan } from '../src/lib/scan';

const homelab = scan(readFileSync(join(__dirname, 'kage/compose/homelab.yml'), 'utf8'));
const ctx = { openDoors: 4, rows: 9, steps: 0, focus: 'db' };

describe('fixSteps', () => {
  const steps = fixSteps(homelab.findings);
  it('fixes the doors first and ends on A, with kage’s own numbers', () => {
    expect(steps[0].rules).toEqual(['R1', 'R4']);
    expect(steps.at(-1)).toMatchObject({ score: 100, grade: 'A' });
  });
  it('never claims a better grade than the real one after the doors alone', () => {
    expect(steps[0]).toMatchObject({ score: 10, grade: 'F' }); // the homelab is still F with the doors closed
  });
  it('climbs monotonically', () => {
    for (let i = 1; i < steps.length; i++) expect(steps[i].score).toBeGreaterThanOrEqual(steps[i - 1].score);
  });
});

describe('storyAt', () => {
  it('has six acts covering the whole scroll, the peak the longest', () => {
    expect(ACTS[0].from).toBe(0);
    expect(ACTS.at(-1)!.to).toBe(1);
    const lengths = ACTS.map((a) => a.to - a.from);
    expect(Math.max(...lengths)).toBe(ACTS[2].to - ACTS[2].from);
  });
  it('never shows an empty first frame', () => expect(storyAt(0, ctx).drive.build).toBeGreaterThan(0));
  it('is day at the start and the end, night at the peak', () => {
    expect(storyAt(0.05, ctx).drive.night).toBe(0);
    expect(storyAt(0.5, ctx).drive.night).toBe(1);
    expect(storyAt(0.95, ctx).drive.night).toBe(0);
  });
  it('lights every open door during the peak and closes them all during the fix', () => {
    expect(storyAt(0.55, ctx).drive.lit).toBe(4);
    expect(storyAt(0.3, ctx).drive.lit).toBe(0);
    expect(storyAt(0.79, ctx).drive.closed).toBe(4);
  });
  it('shows Kage asleep, then alarmed, then calm', () => {
    expect(storyAt(0.05, ctx).kage).toBe('asleep');
    expect(storyAt(0.45, ctx).kage).toBe('alert');
    expect(storyAt(0.95, ctx).kage).toBe('safe');
  });
  it('jumps to act end states under reduced motion', () => {
    const a = storyAt(0.27, ctx, true);
    const b = storyAt(0.55, ctx, true);
    expect(a.drive).toEqual(b.drive);
    expect(a.drive.lit).toBe(4);
  });
});
