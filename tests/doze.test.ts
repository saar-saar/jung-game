import { describe, expect, it } from 'vitest';
import type { Facing } from '../src/art/people.ts';
import { DROWSY, lids, NOD, SETTLED, TopDown } from '../src/modes/topdown.ts';
import { PLACES } from '../src/world/places.ts';

const FRAME = 16;
function byTheFire(facing: Facing = 'left', x = 2) {
  const log: string[] = [];
  const world = new TopDown(PLACES, {
    onThing: () => {}, onArrive: () => {}, onStep: () => {}, onWay: () => {}, markFor: () => null, reducedMotion: false,
    onDescent: (to) => log.push(to), onDrowsy: (on) => log.push(on ? 'drowsy' : 'awake'),
  }, { map: 'hearth', x, y: 8, facing });
  return { log, world, wait: (ms: number, held: Facing | null = null, idle = true) => { for (let t = 0; t < ms; t += FRAME) world.update(FRAME, held, idle); } };
}

describe('the fire at Bollingen', () => {
  it('sends you to sleep if you stand before it and do nothing', () => {
    const { log, wait } = byTheFire();
    wait(DROWSY + NOD - 100);
    expect(log).toEqual(['drowsy']);
    wait(300);
    expect(log).toEqual(['drowsy', 'awake', 'above']);
  });
  it('lets go of you at the first key, and starts from nothing', () => {
    const { log, wait } = byTheFire();
    wait(DROWSY + NOD - 100);
    wait(FRAME, 'left');
    wait(DROWSY + NOD - 100);
    expect(log).toEqual(['drowsy', 'awake', 'drowsy']);
  });
  it('does nothing while you read, talk or look at the title', () => {
    const { log, wait } = byTheFire();
    wait(3 * (DROWSY + NOD), null, false);
    expect(log).toEqual([]);
  });
  it('does nothing with your back to it, or from a step away', () => {
    for (const { log, wait } of [byTheFire('right'), byTheFire('left', 3)]) {
      wait(3 * (DROWSY + NOD));
      expect(log).toEqual([]);
    }
  });
  it('gives you a shadow that gets longer while you stay, and only there', () => {
    const { world, wait } = byTheFire();
    wait(SETTLED - 200);
    const early = world.shadow;
    expect(early, 'whole, before it does anything').toBeGreaterThan(15);
    wait(160);
    expect(world.shadow, 'lies still at first').toBe(early);
    wait(DROWSY);
    expect(world.shadow).toBeGreaterThan(early * 1.5);
    wait(FRAME, 'right');
    wait(3000);
    expect(world.x).toBe(3);
    expect(world.shadow).toBe(0);
  });
  it('closes your eyes all the way, but not in one go', () => {
    expect(lids(0)).toBe(0);
    expect(lids(1)).toBe(1);
    expect(lids(0.31)).toBeLessThan(lids(0.25));
    expect(lids(0.64)).toBeLessThan(lids(0.58));
  });
});
