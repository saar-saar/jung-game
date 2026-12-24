import { describe, expect, it } from 'vitest';
import type { Facing } from '../src/art/people.ts';
import { TopDown } from '../src/modes/topdown.ts';
import { PLACES } from '../src/world/places.ts';
import { isWay } from '../src/world/types.ts';
import { isSolid, partAt, STEP } from '../src/world/world.ts';

const FACINGS = Object.keys(STEP) as Facing[];
const nothing = () => {};
const seen = (map: string, x: number, y: number, facing: Facing) => new TopDown(PLACES, {
  onThing: nothing, onArrive: nothing, onStep: nothing, onWay: nothing, onDescent: nothing, onDrowsy: nothing, markFor: () => null, reducedMotion: true,
}, { map, x, y, facing }).ahead();

describe('looking', () => {
  it('works on anything you can walk over, wherever you stand on it and whichever way you face', () => {
    let squares = 0;
    for (const map of PLACES.flatMap((p) => p.maps)) for (const [y, row] of map.rows.entries()) for (const x of [...row].keys()) {
      const under = partAt(map, x, y);
      if (!under || isWay(under) || isSolid(map, x, y)) continue;
      squares++;
      for (const f of FACINGS) expect(seen(map.id, x, y, f), `${map.id} ${x},${y} ${f}`).toBe(under);
    }
    expect(squares, 'the circle in the floor').toBe(9);
  });
  it('works from just outside the circle, but not with your back to it', () => {
    expect(seen('hearth', 6, 10, 'up')).toMatchObject({ id: 'circle' });
    expect(seen('hearth', 6, 10, 'down')).toBeUndefined();
  });
});
