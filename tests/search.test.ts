import { describe, expect, it } from 'vitest';
import { excerpt, fold, search, spans, termsOf } from '../src/search.ts';

const docs = [
  { key: 'sun', title: 'The sun has a tail', parts: ['A patient at the Burghölzli saw a tail on the sun.', 'Johann Honegger wrote it down.'] },
  { key: 'lake', title: 'Küsnacht', parts: ['Jung kept a boat. He dreamt of a flood in 1913.', 'Psychoanalysis is mentioned here.'] },
  { key: 'mask', title: 'The mask', parts: ['The sun never reaches this stage.'] },
];
const found = (q: string) => search(docs, q).hits.map((h) => h.doc.key);

describe('search', () => {
  it('ignores accents and capitals, and keeps every position where it was', () => {
    expect(found('kusnacht')).toEqual(['lake']);
    expect(found('BURGHOLZLI')).toEqual(['sun']);
    for (const s of ['Küsnacht', '“so antijüdisch wie möglich”', 'Straße', 'naïve ’90s…']) expect(fold(s)).toHaveLength(s.length);
  });
  it('puts titles first', () => expect(found('sun')).toEqual(['sun', 'mask']));
  it('wants every word, wherever on the page it stands', () => expect(found('honegger tail')).toEqual(['sun']));
  it('drops the small words of a half-remembered sentence', () => {
    expect(termsOf('the man who saw a tail on the sun')).toEqual(['man', 'saw', 'tail', 'sun']);
    expect(termsOf('who')).toEqual(['who']);
  });
  it('falls back to the closest and says so', () => {
    const r = search(docs, 'honegger submarine');
    expect(r.hits.map((h) => h.doc.key)).toEqual(['sun']);
    expect(r.all).toBe(false);
    expect(search(docs, 'submarine')).toMatchObject({ hits: [], all: true });
  });
  it('finds a word inside a longer one, a singular from its plural, and a year', () => {
    expect(found('analysis')).toEqual(['lake']);
    expect(found('floods')).toEqual(['lake']);
    expect(found('1913')).toEqual(['lake']);
    expect(found('age')).toEqual([]); // not inside "stage": too short
  });
  it('finds nothing for nothing', () => { expect(found('')).toEqual([]); expect(found(' ?! ')).toEqual([]); });
  it('shows the paragraph that holds the words', () => expect(search(docs, 'honegger').hits[0].part).toBe('Johann Honegger wrote it down.'));
  it('marks whole words', () => expect(spans('Küsnacht and küsnachters', ['kusnacht'])).toEqual([[0, 8], [13, 24]]));
  it('cuts long paragraphs between words, around what was found', () => {
    const long = `${'word '.repeat(100)}needle ${'word '.repeat(100)}`.trim();
    const cut = excerpt(long, ['needle']);
    expect(cut).toMatch(/^…word .*needle.* word…$/);
    expect(cut.length).toBeLessThan(240);
    expect(excerpt('Short.', ['short'])).toBe('Short.');
  });
});
