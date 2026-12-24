/** The world as the map panel shows it: place by place, room by room, with everything that can be looked at. */
import { EGA_SHADES } from '../art/ega.ts';
import type { Palette } from '../art/pixels.ts';
import { LEVELS } from './levels.ts';
import { PLACES } from './places.ts';
import { isSight, type Sight } from './types.ts';
import { findMark } from './world.ts';

/** Something to look at. Entries go by their id, people and remarks by map and mark. */
export interface Spot { key: string; x: number; y: number; thing: Sight }
export interface Room {
  /** The map it is, or the level. A level is one map in several rooms. */
  map: string;
  name: string;
  /** First row of the map that belongs to this room. */
  from: number;
  rows: string[];
  /** Entries in reading order. Their place in this list, counted from 1, is their number on the plan. */
  entries: Spot[];
  /** People and remarks. */
  asides: Spot[];
  /** The level you can get into from here, and the square where that happens. */
  down?: { to: string; x: number; y: number };
}
export interface Area { id: string; name: string; palette: Palette; rooms: Room[] }

export const keyOf = (map: string, mark: string, thing: Sight) => (thing.kind === 'entry' ? thing.id : `${map}:${mark}`);

const split = (spots: Spot[]) => {
  const sorted = spots.sort((a, b) => a.y - b.y || a.x - b.x);
  return { entries: sorted.filter((s) => s.thing.kind === 'entry'), asides: sorted.filter((s) => s.thing.kind !== 'entry') };
};

export const AREAS: Area[] = PLACES.map((place) => ({
  id: place.id,
  name: place.name,
  palette: place.palette,
  rooms: place.maps.map((map) => ({
    map: map.id,
    name: map.name === place.name ? 'Outside' : map.name,
    from: 0,
    rows: map.rows,
    down: Object.entries(map.marks).flatMap(([ch, { thing }]) => {
      if (thing.kind !== 'descent') return [];
      const [x, y] = findMark(map, ch);
      return [{ to: thing.to, x, y }];
    })[0],
    ...split(map.rows.flatMap((row, y) => [...row].flatMap((ch, x): Spot[] => {
      const thing = map.marks[ch]?.thing;
      return isSight(thing) ? [{ key: keyOf(map.id, ch, thing), x, y, thing }] : [];
    }))),
  })),
}));
for (const level of LEVELS) AREAS.push({
  id: level.id,
  name: level.plan.name,
  palette: EGA_SHADES,
  rooms: level.layers.map((layer, i) => ({
    map: level.id,
    name: layer.name,
    from: layer.from,
    rows: level.rows.slice(layer.from, level.layers[i + 1]?.from),
    ...split(level.placed.filter((m) => m.thing.kind !== 'door' && level.layerAt(m.y) === layer)
      .map((m) => ({ key: keyOf(level.id, m.ch, m.thing as Sight), x: m.x, y: m.y - layer.from, thing: m.thing as Sight }))),
  })),
});

export interface Where { area: Area; room: Room; spot: Spot; /** Number on the plan; 0 for people and remarks. */ nr: number }
/** Every spot by its key. */
export const WHERE = new Map<string, Where>(AREAS.flatMap((area) => area.rooms.flatMap((room) => [
  ...room.entries.map((spot, i): [string, Where] => [spot.key, { area, room, spot, nr: i + 1 }]),
  ...room.asides.map((spot): [string, Where] => [spot.key, { area, room, spot, nr: 0 }]),
])));
export const keyFor = (thing: Sight) => [...WHERE.values()].find((w) => w.spot.thing === thing)!.spot.key;
