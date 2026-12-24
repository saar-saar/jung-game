import { describe, expect, it } from 'vitest';
import { FIGURE_NAMES, figure, kneeling, SCENERY_CHARS, VISITOR_PARTS, visitor } from '../src/art/below.ts';
import { BODY_H, bodyAt, CELL, cellOf, holds, step, type Cells, type Held } from '../src/modes/body.ts';
import { LEVELS } from '../src/world/levels.ts';
import { PLACES } from '../src/world/places.ts';
import { arrival, isSolid } from '../src/world/world.ts';
import { search } from '../scripts/search-below.ts';

const held = (h: Partial<Held> = {}): Held => ({ left: false, right: false, up: false, down: false, jump: false, ...h });
/** A little world from rows of text, using the level's own characters. */
const room = (rows: string[]): Cells => (x, y) => ({ '#': 'solid', '-': 'ledge', H: 'ladder' } as const)[rows[y]?.[x] ?? '#'] ?? 'air';
const run = (cells: Cells, body: ReturnType<typeof bodyAt>, h: Partial<Held>, seconds: number) => {
  let highest = body.y;
  for (let t = 0; t < seconds; t += 1 / 120) { step(body, held(h), cells, 1 / 120); highest = Math.min(highest, body.y); }
  return highest;
};

describe('moving in the descent', () => {
  const box = room(['######', '#    #', '#    #', '#    #', '#    #', '######']);
  it('stands still on the ground', () => {
    const b = bodyAt(2, 4);
    run(box, b, {}, 1);
    expect([b.ground, cellOf(b), b.y + BODY_H]).toEqual([true, [2, 4], 5 * CELL]);
  });
  it('is stopped by walls', () => {
    const b = bodyAt(2, 4);
    run(box, b, { right: true }, 2);
    expect(cellOf(b)).toEqual([4, 4]);
  });
  it('jumps higher than two squares and lower than four, once per press', () => {
    const b = bodyAt(2, 4);
    const from = b.y;
    const rise = from - run(box, b, { jump: true }, 3);
    expect(rise).toBeGreaterThan(2 * CELL);
    expect(rise).toBeLessThan(4 * CELL);
    expect(b.ground).toBe(true);
  });
  it('hops lower when the key is let go early', () => {
    const [full, short] = [bodyAt(2, 4), bodyAt(2, 4)];
    const high = run(box, full, { jump: true }, 1);
    step(short, held({ jump: true }), box, 1 / 120);
    expect(run(box, short, {}, 1)).toBeGreaterThan(high + 10);
  });
  it('passes up through a ledge and lands on it', () => {
    const cells = room(['#####', '#   #', '#   #', '#---#', '#   #', '#   #', '#####']);
    const b = bodyAt(2, 5);
    run(cells, b, { jump: true }, 1.5);
    expect(cellOf(b)).toEqual([2, 5]); // three squares up is out of reach: back where it started
    const near = room(['#####', '#   #', '#   #', '#   #', '#---#', '#   #', '#####']);
    const c = bodyAt(2, 5);
    run(near, c, { jump: true }, 1.5);
    expect(cellOf(c)).toEqual([2, 3]);
  });
  it('climbs a ladder through a floor, stands on top and climbs back down', () => {
    const cells = room(['#####', '#   #', '#   #', '##H##', '# H #', '# H #', '#####']);
    const b = bodyAt(2, 5);
    run(cells, b, { up: true }, 3);
    expect([cellOf(b), b.ground, b.climbing]).toEqual([[2, 2], true, false]);
    run(cells, b, { down: true }, 3);
    expect([cellOf(b), b.ground]).toEqual([[2, 5], true]);
  });
});

describe('kneeling in the council hall', () => {
  const SKIN = 6;
  const lowest = (p: ReturnType<typeof visitor>) => Math.max(...[...p.data].flatMap((c, i) => (c === SKIN ? [Math.floor(i / p.w)] : [])));
  it('brings his father’s head to the floor, and yours to one line of pixels above it', () => {
    const [father, you] = [figure('bowed'), kneeling('low')];
    expect(lowest(father)).toBe(father.h - 1);
    expect(lowest(you)).toBe(you.h - 2);
    const head = [...you.data.slice((you.h - 2) * you.w, (you.h - 1) * you.w)].flatMap((c, x) => (c === SKIN ? [x] : []));
    for (const x of head) expect(you.data[(you.h - 1) * you.w + x], 'light under the forehead').toBe(15);
  });
});

describe.each(LEVELS.map((l) => [l.plan.name, l] as const))('%s', (_, level) => {
  const { rows, placed, plan: { marks } } = level;
  it('has rows of equal length and only known characters', () => {
    for (const [y, row] of rows.entries()) {
      expect(row.length, `row ${y}`).toBe(rows[0].length);
      for (const ch of row) expect(' #-=H%S'.includes(ch) || SCENERY_CHARS.includes(ch) || ch in marks, `row ${y}: "${ch}"`).toBe(true);
    }
    for (const ch of Object.keys(marks)) {
      expect(placed.filter((m) => m.ch === ch).length, `mark "${ch}"`).toBe(1);
      expect(SCENERY_CHARS, 'a mark would be drawn as scenery too').not.toContain(ch);
    }
  });
  it('stands every figure on something', () => {
    for (const m of placed) if (!m.ladder) expect(holds(level.cellAt, m.x, m.y + 1), `"${m.ch}"`).toBe(true);
  });
  const slab = rows.join('').includes('S');
  if (slab) it('never traps you while the slab is shut, and lets you reach the ring in it', () => {
    const found = search(level);
    const ring = placed.find((m) => m.lifts)!;
    expect(rows[ring.y + 1][ring.x], 'the ring lies on the slab').toBe('S');
    expect(found.stood.has(`${ring.x},${ring.y}`)).toBe(true);
    expect(found.trapped).toEqual([]);
    expect(found.ways.size).toBe(1);
    expect([...found.stood].every((s) => Number(s.split(',')[1]) <= ring.y), 'nothing below it can be reached yet').toBe(true);
  }, 40_000);
  it('lets you reach everything, never traps you, and has two ways out', () => {
    const found = search(level, slab);
    for (const m of placed) if (m.thing.kind !== 'door') expect(found.stood.has(`${m.x},${m.y}`), `"${m.ch}"`).toBe(true);
    expect(found.trapped).toEqual([]);
    expect(found.outOfBounds).toBe(0);
    expect(found.ways.size).toBe(2);
  }, 40_000);
  it('comes out on free ground', () => {
    const maps = PLACES.flatMap((p) => p.maps);
    for (const m of placed) {
      if (m.thing.kind !== 'door') continue;
      const a = arrival(maps, m.thing);
      expect(isSolid(a.map, a.x, a.y), m.thing.map).toBe(false);
    }
  });
  it('has clean drawings', () => {
    for (const [name, rows] of Object.entries(VISITOR_PARTS)) for (const row of rows) expect(row, name).toMatch(/^[.0-9a-f]{16}$/);
    for (const name of FIGURE_NAMES) expect(figure(name).w, name).toBeGreaterThan(0);
    expect(visitor('climbB').data.some((c) => c >= 0)).toBe(true);
  });
});
