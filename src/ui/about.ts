import { GRADES } from '../art/marks.ts';
import type { Palette } from '../art/pixels.ts';
import { entries, life, sources } from '../content.ts';
import type { Grade } from '../content-types.ts';
import { keyName, keysFor, lookBelow, walkingKeys, type Settings } from '../engine/settings.ts';
import { h, openSheet } from './dom.ts';
import { checkedLine, cited, markImage, sourceLine } from './reader.ts';

/** Where a reader can report a mistake or claim a right. No address of a person stands in the game. */
const TELL_US = 'https://github.com/saar-saar/jung-game/issues';
const link = (href: string, text: string) => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);

interface Hooks { startOver(): void; settings(): void }

export function openAbout(palette: Palette, settings: Settings, hasKeys: boolean, hooks: Hooks, onClose: () => void) {
  const again = h('button', { type: 'button', onclick: () => {
    if (again.dataset.sure) return hooks.startOver();
    again.dataset.sure = 'yes';
    again.textContent = 'Erase my notebook and start over';
  } }, 'Start over');
  const [walk, orWalk] = [walkingKeys(settings), walkingKeys(settings, 1)];
  const to = (action: Parameters<typeof keysFor>[1]) => keysFor(settings, action);
  openSheet('About and sources', 'about', (close) => [
    h('h2', null, 'About and sources'),
    h('p', null, 'You are a visitor. There is nothing to win, no order to follow, and no harm in missing things. If you’d like to know when all this was, there’s a board at the hospital, at the house and at the tower with Jung’s life on it, year by year. The map has it too.'),
    ...(hasKeys ? [
      h('p', null, `To walk, use ${walk === 'arrow keys' ? 'the arrow keys' : walk}${orWalk ? `, or ${orWalk === 'arrow keys' ? 'the arrow keys' : orWalk}` : ''}. To look at whatever you’re facing: ${to('look')}. For the map, where you can find anything you’ve read again: ${to('map')}. For your notebook: ${to('notebook')}.`),
      h('p', null, `Three rooms lead into a dream. On the map they are question marks until you’ve been there. There, up and down climb the ladders. To jump: ${to('jump')} (hold it to jump higher). To look: ${keyName(lookBelow(settings.keys)!, settings.names)}. You can’t get hurt there. Escape, or the Wake up button, takes you back at any moment.`),
    ] : [
      h('p', null, 'Slide your thumb over the cross to walk, and tap Look when you’re facing something. The map finds anything you’ve read again.'),
      h('p', null, 'Three rooms lead into a dream. On the map they are question marks until you’ve been there. There, up and down climb the ladders, and there is a button to jump (hold it to jump higher). You can’t get hurt there. The Wake up button takes you back at any moment.'),
    ]),
    h('p', null, 'Sound, larger text, less movement and other keys are under ', h('button', { type: 'button', class: 'inline', onclick: () => { close(); hooks.settings(); } }, 'Settings'), '.'),
    h('h3', null, 'Fragments'),
    h('p', null, `This isn’t the story of Jung’s life. It’s ${entries.size} pages out of a much longer one. We chose them, and what we could open and check had a say in that: the young Jung speaks here in his own words far more often than the old one.`),
    h('p', null, '“We” are one person and an AI. The person had the idea and decides what goes in. The AI, Claude, read the sources, wrote the pages and the program, and made the drawings and the music. As far as we know, no Jung scholar has read it all through. But every paragraph names its source, so you can look for yourself.'),
    h('p', null, 'What is quoted belongs to its authors, their heirs or their publishers. It is quoted briefly, for comment, with its author and its place. If you hold rights in something here, or have found a mistake, please ', link(TELL_US, 'tell us on GitHub'), '. You need a free account for that, and what you write there is public.'),
    h('p', null, 'Seeweg has no connection with the Jung family, the Foundation of the Works of C.G. Jung or any institute.'),
    h('h3', null, 'For and against'),
    h('p', null, 'Some of Jung’s ideas can be counted: whether dreams make up for the day, whether people come in types. There we say what the counting found, for him and against him. Many can’t. No study will tell you whether a dream meant something. There we say what people have done with an idea, and leave the rest to you. A critic isn’t right because of coming later. Who says something stands beside it, and so does how much of it we’ve read.'),
    h('h3', null, 'The name'),
    cited(life.name),
    h('h3', null, 'What the marks mean'),
    h('ul', { class: 'legend' }, (Object.keys(GRADES) as Grade[]).map((g) => h('li', null, markImage(g, palette), h('span', null, h('b', null, `${GRADES[g].name}. `), GRADES[g].meaning)))),
    h('p', null, 'A mark floats over anything you haven’t read yet. On the map, the numbers you’ve read are filled in and the rest are hollow.'),
    h('h3', null, 'What is made up'),
    h('p', null, 'The buildings are not floor plans of the real Burghölzli, of the house in Küsnacht or of the tower in Bollingen. What stands on the desks was put there by us, and so were the stones: what is carved on them we describe, but how they look here, and where they stand, is our own. The porter, the nurse, the postman and everyone else you can talk to are invented, and they never tell you facts. Real people don’t speak in this game. You read what they wrote, or what others wrote about them.'),
    h('p', null, 'Now and then something is lying on your path outside. That is chance, and nothing else: a coin is tossed each time you step into the open, and which thing it is, and where, are drawn by lot. The game never looks at what you’ve read. The map keeps a list, and counts how much chance alone would have made fit.'),
    h('p', null, 'The music and every other sound are ours too, worked out by the game while you play. No tune is taken from anywhere, and none is meant to be what Jung heard. Everything goes quiet during the word test, because that one measures time.'),
    h('p', null, 'The boathouse and the descent under it are our invention: a set to walk through, not a map of anyone’s mind. Jung described the figures you meet there. How they look is our own drawing, and no picture is copied from the Red Book.'),
    h('p', null, 'The house you can dream at the Burghölzli follows the last and longest version of what Jung said he dreamt: the salon, the brick floor, the Roman cellar, the ring in the slab, the cave and the two skulls. That it gets darker on the way down he said of the dream. That it gets narrower he had written in 1927, about a house he didn’t call a dream. The attic isn’t his, and neither is the furniture. That you get there from a bed in the hospital was our idea.'),
    h('p', null, 'The third dream has no year, and Jung told it in few words. The big Bible, the narrow stair, the hall with its column, the stair to the little door and the millimetre are his. The hall we drew after a guidebook to the real one. The fish on the shelf comes from the Quran and the letter on the doorstep from the Bible. The cushions, the clock and the shoes are ours, and so is the way you get there. Only his father kneels there. The millimetre was Jung’s, so you aren’t asked to act it out.'),
    h('p', null, 'Religion comes up often here, because it did with Jung. What a page says about God, the Bible or the Quran is what he made of them, or what others made of him. For many people these are holy books, and not material for a theory. We’ve tried to keep that in view.'),
    h('p', null, 'Jung wrote about patients, and about people outside Europe, in the language of his time. Quotations keep that language. Where a quotation is in German or Dutch, the English beside it is our own translation.'),
    h('p', null, 'None of this is medical advice. If something here stirs up more than you want to carry alone, talk to someone you trust or to a doctor.'),
    h('h3', null, 'Sources so far'),
    h('ul', { class: 'sources' }, Object.values(sources).sort((a, b) => a.author.localeCompare(b.author) || a.year - b.year).map((s) => h('li', null, sourceLine(s), checkedLine(s)))),
    h('p', null, 'The books from before 1930 linked here are in the public domain in the United States, but may still be protected where you live. Later ones are linked where the Internet Archive or Project Gutenberg has them, to read or to borrow.'),
    h('p', null, 'The letters are Old Standard, by the Old Standard Project Authors, and Pixelify Sans, by the Pixelify Sans Project Authors. Both may be passed on under the ', link('https://scripts.sil.org/OFL', 'SIL Open Font License'), '.'),
    h('div', { class: 'actions' }, again),
  ], onClose);
}
