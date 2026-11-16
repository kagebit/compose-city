// Turns a report into a city plan. Pure: no Three.js here, so it is tested in Node.
import type { Report } from '../lib/types';
import { defaultRules } from '../lib/rules';

export const MAX_DOORS = 6;
/** More buildings than this would not read as a city and would cost a draw call each. */
export const MAX_BUILDINGS = 60;
export const SPACING = 3.4;

/** open: exposed and reported · public: on every interface on purpose (80/443) · bound: localhost or one interface. */
export type DoorState = 'open' | 'public' | 'bound';

export interface Door {
  label: string; // ":3306"
  hostPort: number;
  containerPort: number;
  state: DoorState;
}

export interface Building {
  service: string;
  x: number;
  z: number;
  height: number;
  penalty: number;
  doors: Door[];
  moreDoors: number;
}

export interface CityPlan {
  buildings: Building[];
  worst: string | null;
  extent: number;
  /** Services left out of the drawing because of MAX_BUILDINGS. */
  hidden: number;
}

export const doorKey = (p: { hostIP: string; hostPort: number; containerPort: number; proto: string }) =>
  `${p.hostIP}|${p.hostPort}|${p.containerPort}|${p.proto}`;

export function layoutCity(report: Report): CityPlan {
  const byService = new Map<string, Report['findings']>();
  for (const f of report.findings) if (!f.allowed) byService.set(f.service, [...(byService.get(f.service) ?? []), f]);
  const services = report.services.slice(0, MAX_BUILDINGS);
  const n = services.length;
  const cols = Math.max(1, Math.ceil(Math.sqrt(n)));
  const rows = Math.ceil(n / cols);
  const buildings = services.map((svc, i): Building => {
    const own = byService.get(svc.name) ?? [];
    const penalty = own.reduce((sum, f) => sum + defaultRules.severities[f.severity], 0);
    const exposed = new Set(own.filter((f) => f.port).map((f) => doorKey(f.port!)));
    const all = svc.ports.map(
      (p): Door => ({
        label: `:${p.hostPort || p.containerPort}`,
        hostPort: p.hostPort,
        containerPort: p.containerPort,
        state: exposed.has(doorKey(p)) ? 'open' : p.exposure === 'all' ? 'public' : 'bound',
      }),
    );
    const col = i % cols;
    const row = Math.floor(i / cols);
    return {
      service: svc.name,
      x: (col - (cols - 1) / 2) * SPACING,
      z: (row - (rows - 1) / 2) * SPACING,
      height: 1.4 + 0.045 * Math.min(penalty, 60),
      penalty,
      doors: all.slice(0, MAX_DOORS),
      moreDoors: Math.max(0, all.length - MAX_DOORS),
    };
  });
  const worst = buildings.reduce<Building | null>((w, b) => (b.penalty > (w?.penalty ?? 0) ? b : w), null);
  return { buildings, worst: worst?.service ?? null, extent: Math.max(cols, rows) * SPACING, hidden: report.services.length - n };
}
