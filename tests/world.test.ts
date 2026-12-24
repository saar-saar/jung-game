import { describe, expect, it } from 'vitest';
import { BODY, HEAD, LEGS } from '../src/art/people.ts';
import { TILES } from '../src/art/tiles.ts';
import { PLACES } from '../src/world/places.ts';
import { LEVELS } from '../src/world/levels.ts';
import { intoLevel } from '../src/world/types.ts';
import { arrival, charAt, explore, isSolid, STEP } from '../src/world/world.ts';
import { entries } from '../scripts/load-content.ts';

const maps = PLACES.flatMap((p) => p.maps);
const begin = PLACES[0].start;
const reached = explore(maps, { map: maps.find((m) => m.id === begin.map)!, x: begin.x, y: begin.y });
const canStand = (map: string, x: number, y: number) => reached.has(`${map}:${x},${y}`);

describe('maps', () => {
  it('have names of their own across all places and dreams', () => {
    const names = [...maps, ...LEVELS].map((m) => m.id);
    expect(new Set(names).size).toBe(names.length);
  });
  it('can all be reached on foot from the first gate', () => {
    const seen = new Set([...reached.values()].map((r) => r.spot.map.id));
    expect([...seen].sort()).toEqual(maps.map((m) => m.id).sort());
  });
  it('are rectangular and use only known characters', () => {
    for (const m of maps) {
      for (const [y, row] of m.rows.entries()) {
        expect(row.length, `${m.id} row ${y}`).toBe(m.rows[0].length);
        for (const ch of row) expect(ch in TILES || ch in m.marks, `${m.id} row ${y}: "${ch}"`).toBe(true);
      }
      for (const [ch, mark] of Object.entries(m.marks)) {
        expect(ch in TILES, `${m.id}: mark "${ch}" hides a tile`).toBe(false);
        expect(mark.tile in TILES).toBe(true);
        expect(m.rows.join('').split(ch).length - 1, `${m.id}: mark "${ch}" appears once`).toBe(1);
      }
    }
  });
  it('have no way to walk off the edge', () => {
    for (const { spot } of reached.values()) expect(charAt(spot.map, spot.x, spot.y)).not.toBe(' ');
  });
  it('put you down on free ground after every door, and the door back leads to where you were', () => {
    for (const m of maps) for (const mark of Object.values(m.marks)) {
      if (mark.thing.kind !== 'door') continue;
      const a = arrival(maps, mark.thing);
      expect(isSolid(a.map, a.x, a.y)).toBe(false);
      expect(canStand(m.id, ...((): [number, number] => {
        const back = Object.values(a.map.marks).find((k) => k.thing.kind === 'door' && k.thing.map === m.id)!.thing;
        const b = arrival(maps, back as never);
        return [b.x, b.y];
      })())).toBe(true);
    }
  });
  it('let you face every object and person from a square you can stand on', () => {
    for (const m of maps) for (const [y, row] of m.rows.entries()) for (const [x, ch] of [...row].entries()) {
      const thing = m.marks[ch]?.thing;
      if (!thing || thing.kind === 'door') continue; // the way down has to be reachable too
      expect(Object.values(STEP).some(([dx, dy]) => canStand(m.id, x + dx, y + dy)), `${m.id}: "${ch}"`).toBe(true);
    }
  });
  it('lead into every dream, each in one spot', () => {
    const into = maps.flatMap((m) => Object.values(m.marks)).flatMap((k) => intoLevel(k.thing) ?? []);
    expect(into.sort()).toEqual(LEVELS.map((l) => l.id).sort());
  });
  it('put you down on free ground when you wake', () => {
    for (const l of LEVELS) { const a = arrival(maps, l.plan.wake); expect(canStand(a.map.id, a.x, a.y), l.id).toBe(true); }
  });
  it('contain every written entry exactly once', () => {
    const placed = [...maps.flatMap((m) => Object.values(m.marks)), ...LEVELS.flatMap((l) => l.placed)].flatMap((k) => (k.thing.kind === 'entry' ? [k.thing.id] : []));
    expect(placed.sort()).toEqual(entries.map((e) => e.id).sort());
  });
});

describe('art', () => {
  it('has 16 clean pixels in every row of a character', () => {
    for (const part of [HEAD, BODY, LEGS]) for (const rows of Object.values(part)) for (const row of rows) expect(row).toMatch(/^[.ohcsla]{16}$/);
  });
  it('draws every tile without gaps', () => {
    for (const [ch, t] of Object.entries(TILES)) expect(t.draw().data.includes(-1), `tile "${ch}"`).toBe(false);
  });
});
