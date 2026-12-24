import { describe, expect, it } from 'vitest';
import { ACTIONS, actionFor, assign, clear, keyName, parse, usual, usualKeys, walkingKeys, type Keys, type Outcome } from '../src/engine/settings.ts';

const keysOf = (o: Outcome): Keys => { if (!o.ok) throw new Error(o.why); return o.keys; };
/** No key does two things in the same place, and nothing is without a key. */
const sound = (k: Keys) => {
  for (const jumps of [false, true]) for (const a of ACTIONS) for (const code of k[a]) {
    if (!code) continue;
    const holders = ACTIONS.filter((b) => k[b].includes(code));
    expect(holders.length === 1 || holders.join() === 'look,jump', `${code}: ${holders.join()} (${jumps})`).toBe(true);
  }
  for (const a of ACTIONS) expect(k[a][0], a).toBeTruthy();
  expect(k.look.some((c) => c && actionFor(k, c, true) === 'look'), 'something looks below ground').toBe(true);
};

describe('keys', () => {
  it('jump where you can jump, and look elsewhere, with the same key', () => {
    const k = usualKeys();
    expect(actionFor(k, 'Space', true)).toBe('jump');
    expect(actionFor(k, 'Space', false)).toBe('look');
    expect(actionFor(k, 'Enter', true)).toBe('look');
    expect(actionFor(k, 'KeyZ', false)).toBeUndefined();
    expect(actionFor(k, 'KeyQ', false)).toBeUndefined();
  });
  it('can be put anywhere that is free', () => {
    const k = keysOf(assign(usualKeys(), 'map', 1, 'KeyO'));
    expect(k.map).toEqual(['KeyM', 'KeyO']);
    sound(k);
  });
  it('trade places with the action that had them', () => {
    const o = assign(usualKeys(), 'map', 0, 'KeyN');
    expect(o).toMatchObject({ ok: true, moved: ['notebook'] });
    expect(keysOf(o)).toMatchObject({ map: ['KeyN', null], notebook: ['KeyM', null] });
    sound(keysOf(o));
  });
  it('are not taken from an action that has no other', () => {
    expect(assign(usualKeys(), 'map', 1, 'KeyN')).toEqual({ ok: false, why: 'only', action: 'notebook' });
  });
  it('leave the browser its own', () => {
    for (const c of ['Escape', 'Tab', 'F5', 'ControlLeft', 'MetaRight', '']) expect(assign(usualKeys(), 'map', 0, c)).toEqual({ ok: false, why: 'reserved' });
  });
  it('are given up by both when looking and jumping share one', () => {
    const k = keysOf(assign(usualKeys(), 'map', 0, 'Space'));
    expect(k).toMatchObject({ map: ['Space', null], look: ['KeyM', 'Enter'], jump: ['KeyM', 'KeyZ'] });
    sound(k);
  });
  it('can be cleared as long as one is left', () => {
    expect(keysOf(clear(usualKeys(), 'up', 0)).up).toEqual(['KeyW', null]);
    expect(clear(usualKeys(), 'map', 0)).toEqual({ ok: false, why: 'only', action: 'map' });
  });
  it('leave a way to look where the shared key jumps', () => {
    expect(clear(usualKeys(), 'look', 1)).toEqual({ ok: false, why: 'blind' });
    expect(keysOf(clear(usualKeys(), 'look', 0)).look).toEqual(['Enter', null]);
    expect(parse(JSON.stringify({ keys: { ...usualKeys(), look: ['Space', null] } })).keys).toEqual(usualKeys());
  });
  it('stay usable whatever somebody does to them', () => {
    const codes = ['Space', 'Enter', 'KeyZ', 'KeyM', 'KeyN', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyJ', 'ShiftLeft'];
    let k = usualKeys();
    let seed = 5;
    const pick = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    for (let i = 0; i < 4000; i++) {
      const [a, slot] = [ACTIONS[pick(ACTIONS.length)], pick(2) as 0 | 1];
      const o = pick(5) ? assign(k, a, slot, codes[pick(codes.length)]) : clear(k, a, slot);
      if (o.ok) k = o.keys;
      sound(k);
    }
  });
  it('have names people can read', () => {
    expect(['KeyW', 'Digit3', 'ArrowLeft', 'Numpad8', 'ShiftLeft', 'Semicolon'].map((c) => keyName(c))).toEqual(['W', '3', 'Arrow left', 'Numpad 8', 'Left Shift', 'Semicolon']);
    expect(keyName('Semicolon', { Semicolon: 'Ö' })).toBe('Ö');
    expect(walkingKeys(usual())).toBe('arrow keys');
    expect(walkingKeys(usual(), 1)).toBe('W, A, S and D');
    expect(walkingKeys({ keys: keysOf(clear(usualKeys(), 'up', 1)), names: {} }, 1)).toBeNull();
    expect(walkingKeys({ keys: keysOf(assign(usualKeys(), 'up', 0, 'KeyI')), names: {} })).toBe('I, Arrow left, Arrow down and Arrow right');
  });
});

describe('settings', () => {
  it('come back as they were stored', () => {
    const s = { ...usual(), sound: false, music: 0, text: 3, motion: 'less' as const, names: { Semicolon: 'Ö' } };
    expect(parse(JSON.stringify(s))).toEqual(s);
  });
  it('survive nonsense', () => {
    for (const t of [null, '', 'null', '[]', '7', '{', '{"music":99,"text":-1,"motion":"mad","keys":{"up":["Escape",null]},"names":4,"sound":"yes"}']) expect(parse(t), String(t)).toEqual(usual());
  });
});
