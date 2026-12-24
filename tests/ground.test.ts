import { expect, it } from 'vitest';
import { GROUND } from '../src/sound/ground.ts';
import { PLACES } from '../src/world/places.ts';
import { explore, tileAt } from '../src/world/world.ts';

it('knows what every square you can stand on sounds like', () => {
  const maps = PLACES.flatMap((p) => p.maps);
  const s = PLACES[0].start;
  const known = Object.values(GROUND).join('');
  const missing = new Set([...explore(maps, { map: maps.find((m) => m.id === s.map)!, x: s.x, y: s.y }).values()].map(({ spot }) => tileAt(spot.map, spot.x, spot.y)).filter((t) => !known.includes(t)));
  expect([...missing]).toEqual([]);
});
