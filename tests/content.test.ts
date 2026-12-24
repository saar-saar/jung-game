import { describe, expect, it } from 'vitest';
import { findProblems, quotesIn } from '../src/content-rules.ts';
import type { Entry, Source } from '../src/content-types.ts';
import { entries, life, sources } from '../scripts/load-content.ts';

const source = (over: Partial<Source> = {}): Source => ({
  author: 'A', title: 'T', detail: 'D', year: 1900, url: 'https://x.org', where: 'X', textUrl: 'https://x.org/t', checked: 'passages', checkedOn: '2026-12-24', ...over,
});
const entry = (over: Partial<Entry> = {}): Entry => ({
  id: 'e', title: 'E', grade: 'documented', when: [1900], body: [{ text: 'Something happened.', cites: [{ s: 'a', at: 'p. 1' }] }], question: 'And?', further: [{ s: 'a', note: 'n' }], ...over,
});
const problems = (e: Partial<Entry>, s: Partial<Source> = {}) => findProblems([entry(e)], { a: source(s) });

describe('sourcing rules', () => {
  it('pass for the real content', () => expect(findProblems(entries, sources, life)).toEqual([]));
  it('accept a well-formed entry', () => expect(problems({ unknown: 'where it stands.' })).toEqual([]));
  it('let a book on paper be quoted', () => {
    expect(problems({ body: [{ text: '“word”', cites: [{ s: 'a', at: 'p. 1' }] }] }, { textUrl: undefined, print: true })).toEqual([]);
  });
  it('keep the line on what we don’t know rare enough to be read', () => {
    expect(entries.filter((e) => e.unknown).length).toBeLessThanOrEqual(entries.length / 5);
  });
  it.each([
    ['a paragraph without a source', { body: [{ text: 'x', cites: [] }] }, {}, /no source/],
    ['a citation without a location', { body: [{ text: 'x', cites: [{ s: 'a', at: ' ' }] }] }, {}, /no location/],
    ['an unknown source', { body: [{ text: 'x', cites: [{ s: 'zz', at: 'p. 1' }] }] }, {}, /unknown source/],
    ['a source nobody has opened', {}, { checked: 'unopened' }, /not been opened/],
    ['a quotation that is too long', { body: [{ text: `“${'word '.repeat(41).trim()}”`, cites: [{ s: 'a', at: 'p. 1' }] }] }, {}, /41 words/],
    ['a quotation known only from an abstract', { body: [{ text: '“word”', cites: [{ s: 'a', at: 'abstract' }] }] }, { textUrl: undefined }, /only by its abstract/],
    ['a missing evidence mark', { grade: undefined }, {}, /no evidence mark/],
    ['an idea without a line on how it fared', { grade: 'idea' }, {}, /how it has fared/],
    ['a year that comes from nowhere', { when: [1913] }, {}, /1913 is neither/],
    ['a gap in our knowledge told as a sentence', { unknown: 'Where it stands.' }, {}, /starts small/],
    ['a gap in our knowledge that goes on too long', { unknown: `${'word '.repeat(31).trim()}.` }, {}, /a line or two/],
    ['a gap in our knowledge with a quotation', { unknown: 'who said “no”.' }, {}, /can’t quote/],
    ['no further reading', { further: [] }, {}, /no further reading/],
  ] as [string, Partial<Entry>, Partial<Source>, RegExp][])('refuse %s', (_, e, s, message) => {
    expect(problems(e, s).join('\n')).toMatch(message);
  });
  it('find quotations inside running text', () => expect(quotesIn('He said “one” and “two”.')).toEqual(['one', 'two']));
});
