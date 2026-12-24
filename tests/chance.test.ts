import { describe, expect, it } from 'vitest';
import { chanceOfAny, chanceOfOne, COMBINATIONS, draw, highest, ODDS, PACKETS, rounds } from '../src/chance.ts';

/** The same "chance" every time. */
const seeded = (a: number) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

describe('the marriage packets', () => {
  it('hold 483 couples, with the shares Jung printed', () => {
    expect(PACKETS.reduce((n, p) => n + p.couples, 0)).toBe(483);
    expect(PACKETS.map((p) => ((p.jung / p.couples) * 100).toFixed(1))).toEqual(['10.0', '10.9', '9.6']);
  });
  it('expect the 4.4 per cent that Müller prints', () => expect((ODDS * 100).toFixed(1)).toBe('4.4'));
  it('come close to the odds printed with the article: 1 in 1000, 1 in 10,000 and 1 in 50', () => {
    const odds = PACKETS.map((p) => 1 / chanceOfOne(p.couples, p.jung));
    [1000, 10_000, 50].forEach((printed, i) => {
      expect(odds[i]).toBeGreaterThan(printed / 2);
      expect(odds[i]).toBeLessThan(printed * 2);
    });
  });
  it('are far less surprising once you look for the highest of fifty', () => {
    const [a, b, c] = PACKETS.map((p) => chanceOfAny(p.couples, p.jung));
    expect(a).toBeCloseTo(0.058, 3);
    expect(b).toBeCloseTo(0.0027, 4);
    expect(c).toBeCloseTo(0.795, 1);
  });
  it('are drawn as the arithmetic says', () => {
    const times = 400;
    const seen = rounds(times, seeded(7));
    PACKETS.forEach((p, i) => expect(Math.abs(seen[i] / times - chanceOfAny(p.couples, p.jung))).toBeLessThan(0.06));
  });
  it('give fifty counts, and all of the highest', () => {
    const counts = draw(180, seeded(1));
    expect(counts).toHaveLength(COMBINATIONS);
    expect(counts.reduce((a, b) => a + b) / COMBINATIONS).toBeCloseTo(8, 0);
    expect(highest([1, 5, 2, 5])).toEqual({ nrs: [2, 4], count: 5 });
    expect(chanceOfOne(83, 0)).toBe(1);
  });
});
