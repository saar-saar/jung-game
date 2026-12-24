/** Everything about moving through a map that can be reasoned about without a screen. */
import type { Facing } from '../art/people.ts';
import { TILES } from '../art/tiles.ts';
import { isWay, type Thing, type WorldMap } from './types.ts';

export const STEP: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OUTSIDE = ' ';

export const charAt = (m: WorldMap, x: number, y: number) => m.rows[y]?.[x] ?? OUTSIDE;
export const tileAt = (m: WorldMap, x: number, y: number) => {
  const ch = charAt(m, x, y);
  return m.marks[ch]?.tile ?? ch;
};
export const thingAt = (m: WorldMap, x: number, y: number): Thing | undefined => m.marks[charAt(m, x, y)]?.thing;
/** The same, but anywhere on a thing that covers several squares. */
export const partAt = (m: WorldMap, x: number, y: number): Thing | undefined =>
  thingAt(m, x, y) ?? Object.values(m.marks).find((k) => k.over?.includes(charAt(m, x, y)))?.thing;

export function isSolid(m: WorldMap, x: number, y: number): boolean {
  return thingAt(m, x, y)?.kind === 'person' || TILES[tileAt(m, x, y)].solid;
}

export function findMark(m: WorldMap, mark: string): [number, number] {
  const y = m.rows.findIndex((r) => r.includes(mark));
  if (y < 0) throw new Error(`${m.id}: no mark "${mark}"`);
  return [m.rows[y].indexOf(mark), y];
}

export function arrival(maps: WorldMap[], door: Extract<Thing, { kind: 'door' }>) {
  const map = maps.find((m) => m.id === door.map);
  if (!map) throw new Error(`door to unknown map "${door.map}"`);
  const [x, y] = findMark(map, door.mark);
  const [dx, dy] = STEP[door.facing];
  return { map, x: x + dx, y: y + dy, facing: door.facing };
}

/** Free squares so many steps away, without going through a door. */
export function around(map: WorldMap, x: number, y: number, from: number, to: number): [number, number][] {
  const steps = new Map([[`${x},${y}`, 0]]);
  const queue: [number, number][] = [[x, y]];
  const out: [number, number][] = [];
  while (queue.length) {
    const [cx, cy] = queue.shift()!;
    const n = steps.get(`${cx},${cy}`)!;
    if (n >= from) out.push([cx, cy]);
    if (n === to) continue;
    for (const [dx, dy] of Object.values(STEP)) {
      const [nx, ny] = [cx + dx, cy + dy];
      if (steps.has(`${nx},${ny}`) || isSolid(map, nx, ny) || thingAt(map, nx, ny)) continue;
      steps.set(`${nx},${ny}`, n + 1);
      queue.push([nx, ny]);
    }
  }
  return out;
}

export interface Spot { map: WorldMap; x: number; y: number }

/**
 * Walks everywhere from a starting square, through doors, and returns the steps to each square.
 * Used by the tests to prove nothing is out of reach, and by the scripted playthrough to find its way.
 */
export function explore(maps: WorldMap[], start: Spot): Map<string, { spot: Spot; path: Facing[] }> {
  const key = (s: Spot) => `${s.map.id}:${s.x},${s.y}`;
  const seen = new Map([[key(start), { spot: start, path: [] as Facing[] }]]);
  const queue = [start];
  while (queue.length) {
    const s = queue.shift()!;
    const { path } = seen.get(key(s))!;
    for (const f of Object.keys(STEP) as Facing[]) {
      const [nx, ny] = [s.x + STEP[f][0], s.y + STEP[f][1]];
      if (isSolid(s.map, nx, ny)) continue;
      const thing = thingAt(s.map, nx, ny);
      if (isWay(thing) && thing?.kind !== 'door') continue; // levels seen from the side have their own search
      const next: Spot = thing?.kind === 'door' ? arrival(maps, thing) : { map: s.map, x: nx, y: ny };
      if (seen.has(key(next))) continue;
      seen.set(key(next), { spot: next, path: [...path, f] });
      queue.push(next);
    }
  }
  return seen;
}
