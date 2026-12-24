import { describe, expect, it } from 'vitest';
import { PLAN, zoomOf } from '../src/art/plans.ts';
import { AREAS, WHERE } from '../src/world/rooms.ts';
import { entries } from '../scripts/load-content.ts';

const rooms = AREAS.flatMap((a) => a.rooms);

describe('the map', () => {
  it('shows every entry once', () => {
    expect(rooms.flatMap((r) => r.entries.map((e) => e.key)).sort()).toEqual(entries.map((e) => e.id).sort());
  });
  it('gives everything a key of its own', () => {
    expect(WHERE.size).toBe(rooms.reduce((n, r) => n + r.entries.length + r.asides.length, 0));
  });
  it('places everything inside its room', () => {
    for (const r of rooms) for (const s of [...r.entries, ...r.asides]) {
      expect(r.rows[s.y]?.[s.x], `${r.name} ${s.key}`).toBeDefined();
      if (s.thing.kind !== 'entry') expect(s.key.endsWith(r.rows[s.y][s.x])).toBe(true);
    }
  });
  it('leaves room for the numbers, which are 22 pixels wide', () => {
    for (const r of rooms) for (const a of r.entries) for (const b of r.entries) {
      if (a !== b) expect(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) * PLAN * zoomOf(r), `${a.key} and ${b.key}`).toBeGreaterThanOrEqual(22);
    }
  });
});
