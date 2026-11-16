import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { layoutCity, MAX_DOORS } from '../src/scene/layout';
import { scan } from '../src/lib/scan';

const city = (name: string) => layoutCity(scan(readFileSync(join(__dirname, 'kage/compose', `${name}.yml`), 'utf8')));

describe('layoutCity', () => {
  it('builds one building per service and one door per published port', () => {
    const c = city('homelab');
    expect(c.buildings.map((b) => b.service)).toEqual(['cache', 'db', 'nextcloud', 'portainer', 'proxy']);
    const doors = Object.fromEntries(c.buildings.map((b) => [b.service, b.doors.map((d) => `${d.label}:${d.state}`)]));
    expect(doors).toEqual({
      cache: [':6379:open'],
      db: [':3306:open'],
      nextcloud: [':8080:open'],
      portainer: [':9000:open'],
      proxy: [':80:public', ':443:public'],
    });
  });

  it('marks loopback and single-address ports as bound, not open', () => {
    const c = layoutCity(scan('services:\n  a:\n    image: x:1\n    ports: ["127.0.0.1:5432:5432", "10.0.0.5:6379:6379"]\n'));
    expect(c.buildings[0].doors.map((d) => d.state)).toEqual(['bound', 'bound']);
  });

  it('caps doors and says how many more there are', () => {
    const c = layoutCity(scan('services:\n  a:\n    image: x:1\n    ports: ["8000-8019:8000-8019"]\n'));
    expect(c.buildings[0].doors).toHaveLength(MAX_DOORS);
    expect(c.buildings[0].moreDoors).toBe(20 - MAX_DOORS);
  });

  it('gives the worst building to Kage and taller buildings to riskier services', () => {
    const c = city('homelab');
    expect(c.worst).toBe('portainer');
    const h = Object.fromEntries(c.buildings.map((b) => [b.service, b.height]));
    expect(h.portainer).toBeGreaterThan(h.proxy);
  });

  it('places buildings on a grid without overlap', () => {
    const c = city('ai-stack');
    const spots = new Set(c.buildings.map((b) => `${b.x},${b.z}`));
    expect(spots.size).toBe(c.buildings.length);
  });

  it('is empty for an error', () => {
    expect(layoutCity(scan('nope: [')).buildings).toEqual([]);
  });
});
