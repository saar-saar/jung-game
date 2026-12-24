import { describe, expect, it } from 'vitest';
import { type Answer, median, recalledCorrectly, summarise, WORDS } from '../src/association.ts';

const a = (word: string, ms: number, reply = 'x', recalled?: string): Answer => ({ word, ms, reply, recalled });

describe('word test', () => {
  it('has 24 different words', () => expect(new Set(WORDS).size).toBe(24));
  it('takes the middle value', () => {
    expect(median([9, 1, 5])).toBe(5);
    expect(median([1, 2, 3, 10])).toBe(2.5);
    expect(median([])).toBe(0);
  });
  it('ignores words left unanswered when working out times', () => {
    const s = summarise([a('one', 1000), a('two', 2000), a('three', 90000, '')]);
    expect(s.middle).toBe(1500);
    expect(s.longest).toBe(2000);
  });
  it('marks only answers slower than your own middle, slowest first, up to five', () => {
    const answers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => a(`w${n}`, n * 100));
    expect([...summarise(answers).slow].map((x) => x.ms)).toEqual([1200, 1100, 1000, 900, 800]);
  });
  it('marks nothing when every answer took equally long', () => expect(summarise([a('a', 5), a('b', 5)]).slow.size).toBe(0));
  it('forgives capitals, accents and punctuation in recall, but not another word', () => {
    expect(recalledCorrectly(a('w', 1, 'Café!', ' cafe'))).toBe(true);
    expect(recalledCorrectly(a('w', 1, 'sea', 'lake'))).toBe(false);
    expect(summarise([a('w', 1, 'sea', 'lake'), a('v', 1, 'sea', 'sea')]).changed).toHaveLength(1);
  });
});
