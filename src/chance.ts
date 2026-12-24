/**
 * What pure chance does with Jung's marriage figures. Every combination turns up in 16 of 360 degrees, which gives the
 * 4.4 per cent that Arno Müller prints as the expected value (1958, p. 98). The rest is arithmetic, and ours.
 */
export const COMBINATIONS = 50;
export const ODDS = 16 / 360;

export interface Packet { couples: number; /** How many couples had the commonest combination (Jung 1958, p. 86). */ jung: number }
export const PACKETS: readonly Packet[] = [{ couples: 180, jung: 18 }, { couples: 220, jung: 24 }, { couples: 83, jung: 8 }];

/** For each of the fifty combinations, how many of these couples happen to have it. */
export function draw(couples: number, random: () => number = Math.random): number[] {
  return Array.from({ length: COMBINATIONS }, () => {
    let n = 0;
    for (let i = 0; i < couples; i++) if (random() < ODDS) n++;
    return n;
  });
}

/** The commonest combination, numbered from 1, or all of them if several are equal. */
export function highest(counts: number[]) {
  const count = Math.max(...counts);
  return { nrs: counts.flatMap((n, i) => (n === count ? [i + 1] : [])), count };
}

/** Chance that one combination, picked beforehand, turns up in at least this many couples. */
export function chanceOfOne(couples: number, count: number): number {
  let term = (1 - ODDS) ** couples;
  let below = 0;
  for (let k = 0; k < count; k++) {
    below += term;
    term *= ((couples - k) / (k + 1)) * (ODDS / (1 - ODDS));
  }
  return 1 - below;
}
/** Chance that at least one of the fifty does. */
export const chanceOfAny = (couples: number, count: number) => 1 - (1 - chanceOfOne(couples, count)) ** COMBINATIONS;

/** In how many of so many rounds the commonest combination came at least as high as Jung's, packet by packet. */
export const rounds = (times: number, random: () => number = Math.random) =>
  PACKETS.map((p) => Array.from({ length: times }, () => highest(draw(p.couples, random)).count >= p.jung).filter(Boolean).length);
