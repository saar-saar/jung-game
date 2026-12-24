import { drawStray } from '../art/strays.ts';
import type { Palette } from '../art/pixels.ts';
import { entries } from '../content.ts';
import { expected, type Find, fitting, type Heard, strayById, STRAYS } from '../strays.ts';
import { WHERE } from '../world/rooms.ts';
import { h, openSheet } from './dom.ts';

const count = (n: number, one: string, many = `${one}s`) => `${n === 1 ? 'one' : n} ${n === 1 ? one : many}`;
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
const round = (n: number) => (n < 0.05 ? '0' : n.toFixed(1).replace(/\.0$/, ''));

/** What lay on the path, what the visitor made of it, and what chance alone would have done. */
export function openFinds(finds: readonly Find[], heard: Heard, places: (map: string) => string, palette: Palette, open: (id: string) => void, keep: (text: string) => void, onClose: () => void) {
  const picture = (id: string, label = '') => {
    const canvas = drawStray(id).toCanvas(palette);
    canvas.className = 'stray';
    if (label) { canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', label); canvas.title = label; } else canvas.setAttribute('aria-hidden', 'true');
    return canvas;
  };
  const fits = fitting(heard);
  const met = finds.filter((f) => f.met);
  const rest = finds.filter((f) => !f.met);
  const signs = (list: readonly Find[]) => list.filter((f) => f.sign).length;
  const outOf = (list: readonly Find[]) => `${signs(list)} time${signs(list) === 1 ? '' : 's'} out of ${list.length}`;
  const before = (f: Find) => {
    if (!f.met) return 'nowhere yet';
    const page = entries.get(f.met);
    if (page) return h('button', { type: 'button', class: 'inline', onclick: () => open(page.id) }, page.title);
    const thing = WHERE.get(f.met)?.spot.thing;
    return thing?.kind === 'person' ? `something the ${thing.name.toLowerCase()} said` : 'something you noticed';
  };
  const sum = [
    `${capital(count(finds.length, 'thing'))} lay on your path. ${capital(count(met.length, 'was', 'were'))} something you had come across before, on a page or in a conversation. Chance alone would have managed about ${round(expected(finds))}.`,
    met.length ? `It meant something, you said, ${outOf(met)} when it fitted${rest.length ? `, and ${outOf(rest)} when it didn’t` : ''}.` : '',
  ];

  openSheet('What lay on your path', 'finds', () => [
    h('h2', null, 'What lay on your path'),
    h('p', null, 'Every time you step out into the open, the game tosses a coin. Heads, and something is lying near you. It’s one of these twelve, each as likely as the next, and the spot is drawn by lot as well. The game doesn’t look at what you’ve read or dreamt. Whatever fits, fits by accident.'),
    h('div', { class: 'twelve' }, STRAYS.map((s) => h('span', { class: fits.includes(s) ? 'fits' : '' }, picture(s.id, `${capital(s.name)}${fits.includes(s) ? ', which you’ve come across' : ''}`)))),
    h('p', null, fits.length
      ? `The ${fits.length === 1 ? 'dark one has' : `${fits.length} dark ones have`} turned up in something you’ve read or heard here. So ${fits.length} out of 12 of whatever you find from now on will look like an answer. The more you’ve read, the more will fit.`
      : 'You haven’t come across any of them on a page here yet, so nothing you find now can look like an answer. That changes as you read.'),
    ...(finds.length ? [
      h('h3', null, 'So far'),
      h('ul', { class: 'found' }, finds.map((f) => {
        const s = strayById(f.id)!;
        return h('li', null, picture(f.id), h('span', null, h('b', null, capital(s.name)), `, ${places(f.map)}. `, h('span', { class: 'quiet' }, 'Come across before: '), before(f), '. ', h('span', { class: 'quiet' }, 'You said: '), f.sign ? 'it means something.' : `it’s just ${s.name}.`));
      })),
      ...sum.filter(Boolean).map((t) => h('p', null, t)),
      h('p', { class: 'question' }, 'Which of these would you tell somebody about?'),
      h('div', { class: 'actions' }, h('button', { type: 'button', class: 'main', onclick: () => keep([
        'What lay on my path.',
        ...finds.map((f) => `${capital(strayById(f.id)!.name)}, ${places(f.map)}: ${f.sign ? 'it means something' : `just ${strayById(f.id)!.name}`}`),
      ].join('\n')) }, 'Copy into my notebook')),
    ] : [h('p', null, 'Nothing has turned up so far. Go outside, through any gate or door, and keep an eye on the ground.')]),
  ], onClose);
}
