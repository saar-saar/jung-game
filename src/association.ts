/** The arithmetic behind the word test, following Jung's own method. No interpretation happens here. */

/** 24 of the 100 printed words, in their printed order (Collected Papers, ch. II, pp. 94-95). */
export const WORDS = [
  'head', 'green', 'water', 'to sing', 'dead', 'ship', 'window', 'friendly', 'cold', 'village', 'lake', 'pride',
  'ink', 'angry', 'voyage', 'lamp', 'money', 'bird', 'to part', 'white', 'child', 'old', 'family', 'door',
];

export interface Answer { word: string; reply: string; ms: number; recalled?: string }

/** Jung's "probable average": the middle value once the times are put in order. */
export function median(values: number[]): number {
  if (!values.length) return 0;
  const v = [...values].sort((a, b) => a - b);
  const mid = v.length >> 1;
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
}

const plain = (s: string) => s.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
export const recalledCorrectly = (a: Answer) => plain(a.recalled ?? '') === plain(a.reply);

export function summarise(answers: Answer[], howManySlow = 5) {
  const answered = answers.filter((a) => a.reply.trim());
  const middle = median(answered.map((a) => a.ms));
  const slow = [...answered].filter((a) => a.ms > middle).sort((a, b) => b.ms - a.ms).slice(0, howManySlow);
  return { middle, slow: new Set(slow), longest: Math.max(1, ...answered.map((a) => a.ms)), changed: answered.filter((a) => a.recalled !== undefined && !recalledCorrectly(a)) };
}
