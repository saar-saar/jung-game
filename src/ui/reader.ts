import { GRADES, gradeMark } from '../art/marks.ts';
import type { Palette } from '../art/pixels.ts';
import { life, source } from '../content.ts';
import type { Action, Entry, Grade, Paragraph, Source } from '../content-types.ts';
import { along, chapterOf, lastYear, meanwhile, years } from '../life.ts';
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

const TRY: Record<Action, string> = { test: 'Sit down and try it', chance: 'Open the packets', finds: 'See what lay on your path' };

/** Jung's life as a bar, one piece for each chapter, with these years marked on it. */
/** Where nobody knows the year, no chapter stands out. */
export function lifeBar(when: readonly number[], between = false) {
  const now = between ? undefined : chapterOf(life, when[0]);
  const [from, to] = [along(life, when[0]), along(life, (when[1] ?? when[0]) + 1)];
  return h('div', { class: 'bar-of-life', 'aria-hidden': 'true' },
    life.chapters.map((c) => h('i', { class: c === now ? 'now' : '', style: `flex-grow:${lastYear(life, c) - c.from + 1}` })),
    h('b', { style: `left:${from * 100}%;width:${(to - from) * 100}%` }));
}
const surname = (name: string) => name.split(' ').at(-1)!;
/** "Diaconis and Mosteller 1989", "Rominger et al. 2024", "IAAP". */
export function shortName(s: Source) {
  if (s.short) return s.short;
  const names = s.author.replace(/ \(ed\.\)$/, '').split(/, | and /);
  return `${names.length > 2 ? `${surname(names[0])} et al.` : names.map(surname).join(' and ')} ${s.year}`;
}
/** Where a passage comes from, for the texts that stand outside the pages. */
export const cited = (p: Paragraph) => h('p', null, p.text, ' ', h('span', { class: 'from' }, p.cites.flatMap((c, i) => {
  const s = source(c.s);
  return [i ? '; ' : 'From: ', h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer', title: `${s.author}, ${s.title}` }, shortName(s)), `, ${c.at}`];
}), '.'));

export function openEntry(entry: Entry, palette: Palette, actions: Record<Action | 'write' | 'life', () => void>, onClose: () => void, terms: string[] = []) {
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
    h('div', { class: 'when' }, lifeBar(entry.when, entry.between),
      h('p', null, h('b', null, `${years(entry.when, entry.between)}${entry.between ? '' : '.'}`), ` ${meanwhile(life, entry.when, entry.between)} `, h('button', { type: 'button', class: 'inline', onclick: () => { close(); actions.life(); } }, 'His life, year by year'))),
    h('div', { class: 'columns' },
      h('div', { class: 'text' },
        entry.body.map(paragraph),
        entry.since && [h('h3', null, 'How it has fared'), paragraph(entry.since)],
        entry.unknown && h('p', { class: 'unknown' }, h('b', null, 'What we don’t know:'), ' ', marked(entry.unknown, terms)),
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
