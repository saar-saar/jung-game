import { describe, expect, it } from 'vitest';
import { drawStray, strayIds } from '../src/art/strays.ts';
import { expected, fitting, metBefore, STRAYS, toss } from '../src/strays.ts';
import { PLACES } from '../src/world/places.ts';
import { arrival, around, isSolid, thingAt } from '../src/world/world.ts';
import { entries } from '../scripts/load-content.ts';

/** A small repeatable dice (mulberry32), so that this test says the same thing every time. */
const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};
const maps = PLACES.flatMap((p) => p.maps);
const text = (id: string) => { const e = entries.find((x) => x.id === id)!; return { key: id, text: [e.title, ...e.body.map((p) => p.text)].join(' ') }; };

describe('things on the path', () => {
  it('are twelve, each with a drawing', () => {
    expect(STRAYS).toHaveLength(12);
    expect(strayIds.sort()).toEqual(STRAYS.map((s) => s.id).sort());
    for (const s of STRAYS) expect(drawStray(s.id).data.some((c) => c === 0)).toBe(true);
  });
  it('turn up half of the time, and each as often as the next', () => {
    const roll = dice(7);
    const squares = [[0, 0], [1, 0], [2, 0], [3, 0]] as [number, number][];
    const found = Array.from({ length: 24_000 }, () => toss(squares, roll)).filter((f) => f !== null);
    expect(found.length / 24_000).toBeCloseTo(0.5, 1);
    for (const s of STRAYS) expect(found.filter((f) => f.id === s.id).length / found.length).toBeCloseTo(1 / 12, 1.7);
    for (const [x] of squares) expect(found.filter((f) => f.x === x).length / found.length).toBeCloseTo(1 / 4, 1.5);
  });
  it('don’t turn up where there is no room', () => expect(toss([], () => 0)).toBe(null));
  it('can all be met in something written, sooner or later', () => {
    const all = entries.map((e) => text(e.id));
    for (const s of STRAYS) expect(metBefore(s, all), s.id).toBeDefined();
  });
  it('fit more the more you have read', () => {
    expect(fitting([])).toEqual([]);
    expect(fitting([text('beetle')]).map((s) => s.id)).toEqual(['beetle']);
    expect(fitting([text('beetle'), text('shoemaker')]).map((s) => s.id)).toEqual(['beetle', 'shoe']);
    expect(expected([{ id: 'key', map: 'shore', sign: true, fits: 6 }, { id: 'key', map: 'shore', sign: true, fits: 3 }])).toBe(0.75);
  });
  it('remember the latest page they fit', () => expect(metBefore(STRAYS.find((s) => s.id === 'bone')!, [text('versions'), text('skulls')])).toBe('versions'));
  it('lie on free ground, a few steps from every way out', () => {
    const doors = maps.flatMap((m) => Object.values(m.marks)).flatMap(({ thing }) => (thing.kind === 'door' ? [arrival(maps, thing)] : [])).filter((a) => a.map.outside);
    expect(doors.length).toBeGreaterThan(8);
    for (const a of doors) {
      const squares = around(a.map, a.x, a.y, 3, 8);
      expect(squares.length, `${a.map.id} ${a.x},${a.y}`).toBeGreaterThan(5);
      for (const [x, y] of squares) {
        expect(isSolid(a.map, x, y)).toBe(false);
        expect(thingAt(a.map, x, y)).toBeUndefined();
        expect([x, y]).not.toEqual([a.x, a.y]);
      }
    }
  });
});
