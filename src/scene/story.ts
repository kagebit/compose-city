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
  panel: number; // the act whose words are up; -1 while the light changes and nothing could be read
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
const PAN: [number, number][] = [[0, -4.9], [0.27, -4.9], [0.36, 5.4], [0.7, 5.4], [0.745, -6], [0.87, -6], [0.92, 5.4], [1, 5.4]];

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

  // The sun sinks first (the shadows grow over the page), then the light goes; at the end it comes back.
  const sun = smooth(span(p, 0.24, 0.36)) * (1 - smooth(span(p, 0.87, 0.95)));
  const night = smooth(span(p, 0.27, 0.36)) * (1 - smooth(span(p, 0.87, 0.92)));
  const panel = (p > 0.255 && p < 0.345) || (p > 0.7 && p < 0.735) || (p > 0.87 && p < 0.915) ? -1 : act;
  const lit = span(p, 0.34, 0.5) * ctx.openDoors;
  const closed = Math.round(span(p, 0.74, 0.785) * ctx.openDoors * 4) / 4;
  const zoomIn = smooth(span(p, 0.15, 0.24)) * (1 - smooth(span(p, 0.3, 0.42)));
  const zoom = lerp(0.9, 1.1, zoomIn) * lerp(1, 0.9, smooth(span(p, 0.3, 0.4)));
  const orbit = -0.32 * smooth(span(p, 0.3, 0.52)) * (1 - smooth(span(p, 0.7, 0.9)));
  const rows = Math.floor(span(p, 0.58, 0.67) * ctx.rows + 0.0001);
  const step = Math.floor(span(p, 0.75, 0.845) * ctx.steps + 0.0001);

  const kage: KageState =
    act === 0 ? 'asleep' : act === 1 ? (p > 0.22 ? 'warn' : 'neutral') : act <= 3 ? 'alert' : closed >= ctx.openDoors ? 'safe' : 'alert';

  return {
    act,
    panel,
    rows,
    step,
    kage,
    // Names would crowd the night; the door tags carry it.
    drive: { build: 1, night, sun, lit, closed, zoom, focus: ctx.focus, orbit, labels: act === 1, pan: ctx.centered ? 0 : curve(p, PAN) },
  };
}
