import { spans } from '../search.ts';
import { h } from './dom.ts';

/** Text with the words that were looked for marked in it. */
export function marked(text: string, terms: string[]): (string | HTMLElement)[] {
  const out: (string | HTMLElement)[] = [];
  let at = 0;
  for (const [from, to] of terms.length ? spans(text, terms) : []) {
    out.push(text.slice(at, from), h('mark', null, text.slice(from, to)));
    at = to;
  }
  return [...out, text.slice(at)];
}
