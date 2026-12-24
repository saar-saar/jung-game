import { describe, expect, it } from 'vitest';
import { LYING, STANDING } from '../src/art/lake.ts';
import { along, byChapter, chapterOf, lastYear, meanwhile, years } from '../src/life.ts';
import { AREAS } from '../src/world/rooms.ts';
import { entries, life } from '../scripts/load-content.ts';

describe('Jung’s life', () => {
  it('has a place for every page, once', () => {
    const placed = byChapter(life, entries).flatMap((c) => c.entries.map((e) => e.id));
    expect(placed.sort()).toEqual(entries.map((e) => e.id).sort());
  });
  it('runs on without gaps from birth to death', () => {
    expect(life.chapters[0].from).toBe(1875);
    expect(lastYear(life, life.chapters.at(-1)!)).toBe(1961);
    life.chapters.slice(1).forEach((c, i) => expect(lastYear(life, life.chapters[i])).toBe(c.from - 1));
  });
  it('knows what was going on', () => {
    expect(meanwhile(life, [1906])).toBe('Jung turned 31 that year. He was a doctor at the Burghölzli.');
    expect(meanwhile(life, [1904, 1910])).toMatch(/^Jung turned 29 in 1904\./);
    expect(meanwhile(life, [1961])).toBe('The year Jung died.');
    expect(meanwhile(life, [1938, 1951], true)).toBe('Nobody knows when exactly. Jung was between 63 and 76 years old.');
    expect(chapterOf(life, 1913).id).toBe('down');
  });
  it('writes years and measures them', () => {
    expect([years([1909]), years([1904, 1910]), years([1938, 1951], true)]).toEqual(['1909', '1904–1910', '1938–1951?']);
    expect([along(life, 1875), along(life, 1962), along(life, 1800)]).toEqual([0, 1, 0]);
  });
});

describe('the lake', () => {
  it('has a text, a name and a spot for every place, on both drawings', () => {
    for (const a of AREAS) {
      expect(life.places[a.id], a.id).toBeDefined();
      for (const d of [LYING, STANDING]) {
        expect(d.signs[a.id], a.id).toBeDefined();
        for (const r of a.rooms) expect(d.you[r.map] ?? d.you[a.id], r.map).toBeDefined();
      }
    }
  });
});
