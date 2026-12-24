/** The world as the map panel shows it: place by place, room by room, with everything that can be looked at. */
import { EGA_SHADES } from '../art/ega.ts';
import type { Palette } from '../art/pixels.ts';
import { descent, layerAt, marksBelow } from './descent.ts';
import { PLACES } from './places.ts';
import { isWay, type Sight } from './types.ts';

/** The name saves and the map use for the descent, which is not a map of the waking world. */
export const BELOW = 'below';

/** Something to look at. Entries go by their id, people and remarks by map and mark. */
export interface Spot { key: string; x: number; y: number; thing: Sight }
export interface Room {
  /** The map it is, or the descent. The descent is one map in three rooms. */
  map: string;
  name: string;
  /** First row of the map that belongs to this room. */
  from: number;
  rows: string[];
  /** Entries in reading order. Their place in this list, counted from 1, is their number on the plan. */
  entries: Spot[];
  /** People and remarks. */
  asides: Spot[];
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
    ...split(map.rows.flatMap((row, y) => [...row].flatMap((ch, x): Spot[] => {
      const thing = map.marks[ch]?.thing;
      return thing && !isWay(thing) ? [{ key: keyOf(map.id, ch, thing as Sight), x, y, thing: thing as Sight }] : [];
    }))),
  })),
}));
AREAS.push({
  id: BELOW,
  name: 'Under the boathouse',
  palette: EGA_SHADES,
  rooms: descent.layers.map((layer, i) => ({
    map: BELOW,
    name: layer.name,
    from: layer.from,
    rows: descent.rows.slice(layer.from, descent.layers[i + 1]?.from),
    ...split(marksBelow.filter((m) => m.thing.kind !== 'door' && layerAt(m.y) === layer)
      .map((m) => ({ key: keyOf(BELOW, m.ch, m.thing as Sight), x: m.x, y: m.y - layer.from, thing: m.thing as Sight }))),
  })),
});

export interface Where { area: Area; room: Room; spot: Spot; /** Number on the plan; 0 for people and remarks. */ nr: number }
/** Every spot by its key. */
export const WHERE = new Map<string, Where>(AREAS.flatMap((area) => area.rooms.flatMap((room) => [
  ...room.entries.map((spot, i): [string, Where] => [spot.key, { area, room, spot, nr: i + 1 }]),
  ...room.asides.map((spot): [string, Where] => [spot.key, { area, room, spot, nr: 0 }]),
])));
export const keyFor = (thing: Sight) => [...WHERE.values()].find((w) => w.spot.thing === thing)!.spot.key;
