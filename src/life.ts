/** Where a page belongs in Jung's life. The dates and the texts are in content/life.json. */
import type { Chapter, Entry, Life } from './content-types.ts';

export const BORN = 1875;

export const chapterOf = (life: Life, year: number): Chapter => life.chapters.filter((c) => c.from <= year).at(-1) ?? life.chapters[0];
/** The last year of a chapter: the year before the next one begins. */
export const lastYear = (life: Life, c: Chapter) => (life.chapters[life.chapters.indexOf(c) + 1]?.from ?? life.end + 1) - 1;
/** "1904", "1904–1910", or "1938–1951?" where the year is somewhere in between. */
export const years = ([from, to]: readonly number[], between = false) => (to && to !== from ? `${from}–${to}${between ? '?' : ''}` : String(from));

/** Where a year lies between birth and death, from 0 to 1. */
export const along = (life: Life, year: number) => Math.min(1, Math.max(0, (year - BORN) / (life.end + 1 - BORN)));

/** What was going on, in a line. We give the age he reached that year, so no birthday is needed. He died before his in 1961. */
export function meanwhile(life: Life, [year, to]: readonly number[], between = false): string {
  if (between) return `Nobody knows when exactly. Jung was between ${year - BORN} and ${to - BORN} years old.`;
  if (year >= life.end) return 'The year Jung died.';
  return `Jung turned ${year - BORN} ${to ? `in ${year}` : 'that year'}. ${chapterOf(life, year).then}`;
}

/** Entries by chapter, the earliest first. */
export const byChapter = (life: Life, entries: Iterable<Entry>) => {
  const sorted = [...entries].sort((a, b) => a.when[0] - b.when[0] || (a.when[1] ?? 0) - (b.when[1] ?? 0));
  return life.chapters.map((chapter) => ({ chapter, entries: sorted.filter((e) => chapterOf(life, e.when[0]) === chapter) }));
};
