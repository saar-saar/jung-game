/** Finding something back among what you've read. No screen involved, so it can be tested on its own. */
export interface Doc { key: string; title: string; /** Everything readable on the page, a paragraph at a time. */ parts: string[] }
export interface Hit { doc: Doc; /** The paragraph that fits best, or null when only the title does. */ part: string | null }
export interface Found {
  hits: Hit[];
  terms: string[];
  /** False when nothing holds every word asked for and the hits are merely the closest. */
  all: boolean;
}

const WORD = /[\p{L}\p{N}]+/gu;
const SMALL = new Set('a an and are as at be been by did do for from had has have he her him his how i in is it its me my not of on or our she that the their them there they this to was we were what when where which who why with you your'.split(' '));

/** Lower case without accents, and exactly as long as the original, so positions carry over. */
export const fold = (s: string) => s.replace(/[^\x00-\x7f]/g, (c) => {
  const plain = c.normalize('NFD')[0].toLowerCase();
  return plain.length === 1 ? plain : c;
}).toLowerCase();

/** The words worth looking for. A plural finds the singular too. */
export function termsOf(query: string): string[] {
  const words = [...new Set(fold(query).match(WORD) ?? [])];
  const telling = words.filter((w) => !SMALL.has(w) && w.length > 1);
  return [...new Set((telling.length ? telling : words).map((w) => (w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w)))];
}
/** Short terms have to start a word; longer ones may sit inside it, as in psychoanalysis. */
const fits = (word: string, term: string) => word.startsWith(term) || (term.length >= 4 && word.includes(term));

/** Where the terms occur, as whole words: [from, to] pairs. */
export function spans(text: string, terms: string[]): [number, number][] {
  return [...fold(text).matchAll(WORD)].filter((m) => terms.some((t) => fits(m[0], t))).map((m) => [m.index, m.index + m[0].length]);
}
const held = (text: string, terms: string[]) => {
  const words = fold(text).match(WORD) ?? [];
  return terms.filter((t) => words.some((w) => fits(w, t)));
};

export function search(docs: Doc[], query: string): Found {
  const terms = termsOf(query);
  if (!terms.length) return { hits: [], terms, all: true };
  const scored = docs.map((doc) => {
    const title = held(doc.title, terms).length;
    const parts = doc.parts.map((p) => held(p, terms));
    const best = Math.max(0, ...parts.map((p) => p.length));
    return {
      hit: { doc, part: best ? doc.parts[parts.findIndex((p) => p.length === best)] : null },
      count: new Set([...held(doc.title, terms), ...parts.flat()]).size,
      rank: title * 100 + best * 10 + Math.min(9, parts.filter((p) => p.length).length),
    };
  }).filter((s) => s.count);
  const most = Math.max(0, ...scored.map((s) => s.count));
  return {
    hits: scored.filter((s) => s.count === most).sort((a, b) => b.rank - a.rank).map((s) => s.hit),
    terms,
    all: most === terms.length || !scored.length,
  };
}

/** A stretch of the text around the first word found, cut between words. */
export function excerpt(text: string, terms: string[], length = 230): string {
  if (text.length <= length * 1.25) return text;
  const at = spans(text, terms)[0]?.[0] ?? 0;
  let from = Math.max(0, Math.min(at - length * 0.35, text.length - length));
  let to = Math.min(text.length, from + length);
  from = from > 0 ? text.indexOf(' ', from) + 1 : 0;
  to = to < text.length ? text.lastIndexOf(' ', to) : to;
  return `${from > 0 ? '…' : ''}${text.slice(from, to)}${to < text.length ? '…' : ''}`;
}
