import { GRADES, gradeMark } from '../art/marks.ts';
import type { Palette } from '../art/pixels.ts';
import { source } from '../content.ts';
import type { Action, Entry, Grade, Paragraph, Source } from '../content-types.ts';
import { h, openSheet } from './dom.ts';
import { marked } from './marked.ts';

const CHECKED: Record<Source['checked'], string> = {
  passages: 'We read the cited passages in the source itself.',
  abstract: 'We read the abstract or summary only, so nothing is quoted from it.',
  unopened: 'We haven’t opened this one.',
};

export function markImage(grade: Grade, palette: Palette) {
  const canvas = gradeMark(grade).toCanvas(palette);
  canvas.className = 'mark';
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}

const ACCESS = { free: 'free to read', paid: 'paid access' };
const access = (s: Source) => s.access ? ` (${ACCESS[s.access]})` : '';

export function sourceLine(s: Source) {
  return [`${s.author}, `, h('cite', null, s.title), `, ${s.detail}. `, h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer' }, s.where), `${access(s)}. `];
}
export const checkedLine = (s: Source) => h('span', { class: 'checked' }, CHECKED[s.checked]);

const TRY: Record<Action, string> = { test: 'Sit down and try it', chance: 'Open the packets' };

export function openEntry(entry: Entry, palette: Palette, actions: Record<Action | 'write', () => void>, onClose: () => void, terms: string[] = []) {
  // Number sources in the order they are first used.
  const order = [...new Set([...entry.body, ...(entry.since ? [entry.since] : [])].flatMap((p) => p.cites.map((c) => c.s)))];
  const paragraph = (p: Paragraph) =>
    h('p', null, marked(p.text, terms), p.cites.map((c) => {
      const n = order.indexOf(c.s) + 1;
      return h('a', { class: 'ref', href: `#source-${n}`, title: c.at, 'aria-label': `Source ${n}, ${c.at}`, onclick: (e: Event) => {
        e.preventDefault();
        const target = document.getElementById(`source-${n}`)!;
        target.focus();
        target.scrollIntoView({ block: 'nearest' });
      } }, String(n));
    }));
  const places = (id: string) => [...new Set([...entry.body, ...(entry.since ? [entry.since] : [])].flatMap((p) => p.cites.filter((c) => c.s === id).map((c) => c.at)))].join('; ');
  const grade = GRADES[entry.grade];

  const sheet = openSheet(entry.title, 'entry', (close) => [
    // The game speaking about the page, in its own lettering. The page itself starts at the title.
    h('p', { class: 'grade' }, h('span', { class: 'tag' }, markImage(entry.grade, palette)), h('span', null, h('b', null, `${grade.name}.`), ` ${grade.meaning}`)),
    h('h2', null, entry.title),
    h('div', { class: 'columns' },
      h('div', { class: 'text' },
        entry.body.map(paragraph),
        entry.since && [h('h3', null, 'How it has fared'), paragraph(entry.since)],
        h('p', { class: 'question' }, entry.question),
        h('div', { class: 'actions' },
          entry.action && h('button', { type: 'button', class: 'main', onclick: () => { close(); actions[entry.action!](); } }, TRY[entry.action]),
          h('button', { type: 'button', onclick: () => { close(); actions.write(); } }, 'Write about this'))),
      h('aside', null,
        h('h3', null, 'Read further'),
        h('ul', null, entry.further.map((f) => {
          const s = source(f.s);
          return h('li', null, h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer' }, s.title), ` (${s.author.replace(/ \(ed\.\)$/, '')}, ${s.year}${s.access ? `, ${ACCESS[s.access]}` : ''}). ${f.note}`, s.checked === 'unopened' && h('span', { class: 'checked' }, ` ${CHECKED.unopened}`));
        })),
        h('h3', null, 'Sources'),
        h('ol', { class: 'sources' }, order.map((id, i) => h('li', { id: `source-${i + 1}`, tabindex: '-1' }, sourceLine(source(id)), source(id).checked === 'passages' && h('span', { class: 'at' }, `Used here: ${places(id)}. `), checkedLine(source(id))))))),
  ], onClose);
  if (terms.length) sheet.querySelector('mark')?.scrollIntoView({ block: 'center' });
}
