// The scroll story as a pure function of scroll progress: p (0…1) → what the city and the page show.
// Tested in Node; the page only applies the result.
import { score } from '../lib/rules';
import type { Finding } from '../lib/types';
import type { DriveState } from './city';

export const ACTS = [
  { id: 'build', from: 0, to: 0.14 },
  { id: 'safe', from: 0.14, to: 0.26 },
  { id: 'night', from: 0.26, to: 0.56 }, // the peak: the largest span
  { id: 'scan', from: 0.56, to: 0.7 },
  { id: 'fix', from: 0.7, to: 0.88 },
  { id: 'yours', from: 0.88, to: 1 },
] as const;

export type KageState = 'asleep' | 'neutral' | 'warn' | 'alert' | 'safe';

export interface FixStep {
  rules: string[]; // fixed together in this step
  score: number;
  grade: string;
}

export interface StoryFrame {
  act: number; // index into ACTS
  drive: DriveState;
  rows: number; // terminal rows shown in the scan act
  step: number; // fix steps applied (0 = none)
  kage: KageState;
}

const clamp01 = (t: number) => Math.min(Math.max(t, 0), 1);
const span = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const smooth = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Piecewise curve through [p, value] points, eased between them. */
function curve(p: number, pts: [number, number][]): number {
  for (let i = 1; i < pts.length; i++) {
    if (p <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], smooth(span(p, pts[i - 1][0], pts[i][0])));
  }
  return pts[pts.length - 1][1];
}

// Where the city sits on screen in each act, so the words always have clear ground.
const PAN: [number, number][] = [[0, -4.5], [0.12, -4.5], [0.2, -1.5], [0.27, -1.5], [0.38, 1.5], [0.56, 2.5], [0.64, 3.2], [0.72, -4], [0.86, -4], [0.94, 5], [1, 5]];

/**
 * The real grade after fixing what kage reports, rule by rule: the doors first (R1, R4), then the
 * rest in rule order. Every number comes from kage's own scoring.
 */
export function fixSteps(findings: Finding[]): FixStep[] {
  const present = [...new Set(findings.map((f) => f.ruleID))];
  const order = [['R1', 'R4'], ...present.filter((r) => r !== 'R1' && r !== 'R4').sort((a, b) => Number(a.slice(1)) - Number(b.slice(1))).map((r) => [r])];
  const fixed = new Set<string>();
  const steps: FixStep[] = [];
  for (const rules of order) {
    if (!rules.some((r) => present.includes(r))) continue;
    rules.forEach((r) => fixed.add(r));
    steps.push({ rules: rules.filter((r) => present.includes(r)), ...score(findings.filter((f) => !fixed.has(f.ruleID))) });
  }
  return steps;
}

/** reduced: jump between the end states of each act instead of moving continuously. */
export function storyAt(p: number, ctx: { openDoors: number; rows: number; steps: number; focus: string; centered?: boolean }, reduced = false): StoryFrame {
  p = clamp01(p);
  let act = ACTS.findIndex((a) => p < a.to);
  if (act < 0) act = ACTS.length - 1;
  if (reduced) p = ACTS[act].to - 0.0001;

  const build = lerp(0.06, 1, smooth(span(p, 0, 0.12)));
  const night = smooth(span(p, 0.27, 0.4)) * (1 - smooth(span(p, 0.8, 0.88)));
  const lit = span(p, 0.36, 0.53) * ctx.openDoors;
  const closed = Math.round(span(p, 0.71, 0.78) * ctx.openDoors * 4) / 4;
  const zoomIn = smooth(span(p, 0.15, 0.24)) * (1 - smooth(span(p, 0.3, 0.42)));
  const zoom = lerp(1, 1.7, zoomIn) * lerp(1, 0.9, smooth(span(p, 0.3, 0.4)) * (1 - smooth(span(p, 0.72, 0.86)))) * lerp(1, 0.94, span(p, 0.88, 1));
  const orbit = -0.32 * smooth(span(p, 0.3, 0.52)) * (1 - smooth(span(p, 0.7, 0.9)));
  const rows = Math.floor(span(p, 0.58, 0.67) * ctx.rows + 0.0001);
  const step = Math.floor(span(p, 0.74, 0.87) * ctx.steps + 0.0001);

  const kage: KageState =
    act === 0 ? 'asleep' : act === 1 ? (p > 0.22 ? 'warn' : 'neutral') : act <= 3 ? 'alert' : closed >= ctx.openDoors ? 'safe' : 'alert';

  return {
    act,
    rows,
    step,
    kage,
    // Names would crowd the night; the door tags carry it.
    drive: { build, night, lit, closed, zoom, focus: zoomIn > 0.01 ? ctx.focus : null, orbit, labels: act === 1 || act >= 4, pan: ctx.centered ? 0 : curve(p, PAN) },
  };
}
