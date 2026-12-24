import { describe, expect, it } from 'vitest';
import type { Facing } from '../src/art/people.ts';
import { DIM, falling, GOING, rowAt } from '../src/modes/going.ts';
import { TopDown } from '../src/modes/topdown.ts';
import { PLACES } from '../src/world/places.ts';

const FRAME = 16;
const HATCH = { map: 'boathouse', x: 7, y: 4, facing: 'up' } as const;
const BED = { map: 'upstairs', x: 27, y: 10, facing: 'up' } as const;
function at(start: { map: string; x: number; y: number; facing: Facing }, reducedMotion = false) {
  const log: string[] = [];
  const world = new TopDown(PLACES, {
    onThing: () => {}, onArrive: () => {}, onStep: () => {}, onWay: () => {}, markFor: () => null, reducedMotion,
    onDescent: (to) => log.push(to), onDrowsy: (on) => log.push(on ? 'going' : 'gone'),
  }, start);
  return { log, world, wait: (ms: number, held: Facing | null = null, idle = true) => { for (let t = 0; t < ms; t += FRAME) world.update(FRAME, held, idle); } };
}
const STEP = 220;

describe('the ways down', () => {
  it('take their time, even with the key still held', () => {
    for (const [start, level, how] of [[HATCH, 'below', 'drop'], [BED, 'dream', 'sink']] as const) {
      const { log, world, wait } = at(start);
      wait(STEP, 'up');
      expect(log).toEqual(['going']);
      expect(world.busy).toBe(true);
      wait(GOING[how] - 200, 'up');
      expect(log).toEqual(['going']);
      wait(400, 'up');
      expect(log).toEqual(['going', 'gone', level]);
    }
  });
  it('let you skip ahead with a new key, or with the one for looking', () => {
    const one = at(HATCH);
    one.wait(STEP, 'up');
    one.wait(100);
    one.wait(50, 'left');
    expect(one.log).toEqual(['going', 'gone', 'below']);
    const two = at(BED);
    two.wait(STEP, 'up');
    two.world.act();
    two.wait(50, 'up');
    expect(two.log).toEqual(['going', 'gone', 'dream']);
  });
  it('wait while a panel is open', () => {
    const { log, wait } = at(HATCH);
    wait(STEP, 'up');
    wait(3 * GOING.drop, null, false);
    expect(log).toEqual(['going']);
  });
  it('are shorter, and only get dark, with reduced motion', () => {
    const { log, wait } = at(BED, true);
    wait(STEP, 'up');
    wait(DIM + 100);
    expect(log).toEqual(['going', 'gone', 'dream']);
    expect(DIM).toBeLessThan(GOING.sink);
  });
  it('take the house away from the ground up, and you with nothing left under you', () => {
    expect(rowAt(1200, 0, 12).dy).toBeGreaterThan(rowAt(1200, 3, 12).dy);
    expect(rowAt(0, 0, 12)).toMatchObject({ dx: 0, dy: 0, gone: false });
    for (const rows of [3, 12, 40]) expect(rowAt(GOING.sink - 250, rows, rows).gone, `${rows} rows`).toBe(true);
    expect(falling(0).size).toBe(1);
    expect(falling(GOING.drop).size).toBeCloseTo(0);
    expect(new Set(Array.from({ length: 30 }, (_, i) => falling(i * 90).facing)).size).toBe(4);
  });
});
