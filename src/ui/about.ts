import { GRADES } from '../art/marks.ts';
import type { Palette } from '../art/pixels.ts';
import { sources } from '../content.ts';
import type { Grade } from '../content-types.ts';
import { h, openSheet } from './dom.ts';
import { checkedLine, markImage, sourceLine } from './reader.ts';

export function openAbout(palette: Palette, startOver: () => void, onClose: () => void) {
  const again = h('button', { type: 'button', onclick: () => {
    if (again.dataset.sure) return startOver();
    again.dataset.sure = 'yes';
    again.textContent = 'Erase my notebook and start over';
  } }, 'Start over');
  openSheet('About and sources', 'about', () => [
    h('h2', null, 'About and sources'),
    h('p', null, 'You are a visitor. There is nothing to win, no order to follow, and no harm in missing things.'),
    h('p', null, 'Walk with the arrow keys or WASD. Space or Enter looks at whatever you’re facing. M opens the map, where you can find anything you’ve read again. N opens your notebook.'),
    h('p', null, 'Below ground, up and down climb the ladders, Space jumps (hold it to jump higher) and Enter looks. You can’t get hurt there. Escape, or the Wake up button, takes you back at any moment.'),
    h('h3', null, 'What the marks mean'),
    h('ul', { class: 'legend' }, (Object.keys(GRADES) as Grade[]).map((g) => h('li', null, markImage(g, palette), h('span', null, h('b', null, `${GRADES[g].name}. `), GRADES[g].meaning)))),
    h('p', null, 'A mark floats over anything you haven’t read yet. On the map, the numbers you’ve read are filled in and the rest are hollow.'),
    h('h3', null, 'What is made up'),
    h('p', null, 'The buildings are not floor plans of the real Burghölzli, of the house in Küsnacht or of the tower in Bollingen. What stands on the desks was put there by us, and so were the stones: what is carved on them we describe, but how they look here, and where they stand, is our own. The porter, the nurse, the postman and everyone else you can talk to are invented, and they never tell you facts. Real people don’t speak in this game. You read what they wrote, or what others wrote about them.'),
    h('p', null, 'The boathouse and the descent under it are our invention: a set to walk through, not a map of anyone’s mind. Jung described the figures you meet there. How they look is our own drawing, and no picture is copied from the Red Book.'),
    h('p', null, 'Jung wrote about patients, and about people outside Europe, in the language of his time. Quotations keep that language. Where a quotation is in German, the English beside it is our own translation.'),
    h('p', null, 'None of this is medical advice. If something here stirs up more than you want to carry alone, talk to someone you trust or to a doctor.'),
    h('h3', null, 'Sources so far'),
    h('ul', { class: 'sources' }, Object.values(sources).sort((a, b) => a.author.localeCompare(b.author) || a.year - b.year).map((s) => h('li', null, sourceLine(s), checkedLine(s)))),
    h('p', null, 'Seeweg has no connection with the Jung family, the Foundation of the Works of C.G. Jung or any institute. Jung’s writings are quoted briefly, for comment. The older texts linked here are in the public domain in the United States but may still be protected where you live.'),
    h('div', { class: 'actions' }, again),
  ], onClose);
}
