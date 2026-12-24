import { chanceOfAny, COMBINATIONS, draw, highest, ODDS, PACKETS, type Packet, rounds } from '../chance.ts';
import { h, openSheet } from './dom.ts';

const TOP = 16; // per cent at the upper edge of every chart, so that the three can be compared
const NAMES = ['first', 'second', 'third'];
const share = (n: number, couples: number) => `${((n / couples) * 100).toFixed(1)} %`;
const height = (percent: number) => `${Math.min(100, (percent / TOP) * 100).toFixed(2)}%`;
const named = (nrs: number[]) => (nrs.length === 1 ? `number ${nrs[0]}` : `numbers ${nrs.slice(0, -1).join(', ')} and ${nrs.at(-1)}`);
const inAHundred = (p: number) => (p < 0.01 ? (p * 100).toFixed(1) : String(Math.round(p * 100)));

/** Jung's three packets, filled by lot. It shows what chance does and leaves the rest to the visitor. */
export function openPackets(keep: (text: string) => void, onClose: () => void) {
  let drawn: number[][] = [];
  const body = h('div', { class: 'test chance' });
  const show = (heading: HTMLElement, ...nodes: (Node | string)[]) => {
    body.replaceChildren(heading, ...nodes);
    heading.focus();
    body.closest('dialog')!.scrollTop = 0;
  };
  const title = (text: string) => h('h2', { tabindex: '-1' }, text);

  const chart = (counts: number[], { couples, jung }: Packet) => {
    const best = highest(counts);
    const say = (i: number) => `Number ${i + 1}: ${counts[i]} of ${couples} couples, ${share(counts[i], couples)}.`;
    const readout = h('p', { class: 'readout' }, say(best.nrs[0] - 1));
    const bars = h('div', {
      class: 'bars', role: 'img', 'aria-label': `Fifty columns, one for each combination. The highest: ${named(best.nrs)}, with ${share(best.count, couples)}. The average is 4.4 per cent.`,
      onpointermove: (e: PointerEvent) => {
        const box = bars.getBoundingClientRect();
        const i = Math.max(0, Math.min(COMBINATIONS - 1, Math.floor(((e.clientX - box.left) / box.width) * COMBINATIONS)));
        readout.textContent = say(i);
        bars.querySelector('.on')?.classList.remove('on');
        bars.children[i].classList.add('on');
      },
      onpointerleave: () => { readout.textContent = say(best.nrs[0] - 1); bars.querySelector('.on')?.classList.remove('on'); },
    }, counts.map((n, i) => h('span', { class: best.nrs.includes(i + 1) ? 'best' : '', style: `--h:${height((n / couples) * 100)}` })),
      h('i', { style: `bottom:${height(ODDS * 100)}` }),
      h('i', { style: `bottom:${height((jung / couples) * 100)}` }));
    return h('figure', null, h('figcaption', null, `Lower line: the average, 4.4 %. Upper line: Jung’s highest, ${share(jung, couples)}.`), bars, readout,
      h('details', null, h('summary', null, 'All fifty in numbers'), h('p', null, counts.map((n, i) => `${i + 1}: ${n}`).join(', '), '.')));
  };

  const open = (i: number) => {
    const packet = PACKETS[i];
    drawn[i] = draw(packet.couples);
    const best = highest(drawn[i]);
    const last = i === PACKETS.length - 1;
    show(
      title(`The ${NAMES[i]} packet: ${packet.couples} couples`),
      h('p', null, `Each column is one of the fifty combinations. Its height is the share of couples who have it. ${i ? 'These are other couples, drawn afresh.' : 'Nothing was at work here but the draw.'}`),
      chart(drawn[i], packet),
      h('p', null, `${named(best.nrs).replace('n', 'N')} ${best.nrs.length === 1 ? 'stands' : 'stand'} out, with ${share(best.count, packet.couples)}.${i ? ` Last time it was ${named(highest(drawn[i - 1]).nrs)}.` : ' If you had to explain that, you’d think of something.'}`),
      h('div', { class: 'actions' }, h('button', { type: 'button', class: 'main', onclick: () => (last ? result() : open(i + 1)) }, last ? 'Lay them side by side' : `Open the ${NAMES[i + 1]} packet`)));
  };

  const result = () => {
    const best = drawn.map(highest);
    const hundred = rounds(100);
    const expected = PACKETS.map((p) => chanceOfAny(p.couples, p.jung));
    const again = h('button', { type: 'button', class: 'main', onclick: () => { drawn = []; open(0); } }, 'Draw again');
    show(
      title('Side by side'),
      h('table', { class: 'times' },
        h('caption', null, 'The highest of fifty in each packet: his, and yours, which came out of a lottery. We went on to draw all the packets a hundred times more, and counted how often chance came as high as his.'),
        h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Couples'), h('th', { scope: 'col', class: 'num' }, 'Jung’s'), h('th', { scope: 'col', class: 'num' }, 'Yours'), h('th', { scope: 'col', class: 'num' }, 'As high as his'))),
        h('tbody', null, PACKETS.map((p, i) => h('tr', null,
          h('th', { scope: 'row' }, String(p.couples)),
          h('td', { class: 'num' }, share(p.jung, p.couples)),
          h('td', { class: 'num' }, share(best[i].count, p.couples)),
          h('td', { class: 'num' }, `${hundred[i]} in 100`))))),
      h('h3', null, 'What this does and doesn’t tell you'),
      h('p', null, `In the long run it’s ${inAHundred(expected[0])}, ${inAHundred(expected[1])} and ${inAHundred(expected[2])} in 100. So his third packet is nothing special, the first is unusual, and the second is rare. The odds printed above his article are much longer: 1 in 1,000, 1 in 10,000 and 1 in 50. They fit a combination you name before you look. He looked first, at all fifty.`),
      h('p', null, 'If the second one keeps nagging at you: his couples weren’t drawn by lot, and he hadn’t laid down beforehand what would count. Arno Müller did lay it down, took 600 couples, and the peaks weren’t there. A lottery in a browser can’t settle more than that, and real horoscopes are a little less tidy than our fifty equal chances.'),
      h('p', null, 'The couples are made up, and so is the lottery. The figures for Jung are his own, from page 86. The 4.4 per cent is from Müller, page 98. The sums are ours.'),
      h('p', { class: 'question' }, 'What have you explained lately that may only have been the highest of fifty?'),
      h('div', { class: 'actions' }, again, h('button', { type: 'button', onclick: () => keep([
        'Marriages drawn by lot. The highest of fifty combinations:',
        ...PACKETS.map((p, i) => `${p.couples} couples: ${named(best[i].nrs)}, ${share(best[i].count, p.couples)} (Jung ${share(p.jung, p.couples)})`),
      ].join('\n')) }, 'Copy into my notebook')));
  };

  openSheet('Three packets', 'word-test', () => [body], onClose);
  show(
    title('Three packets on the desk'),
    h('p', null, 'Jung’s packets held real couples. These hold couples drawn by lot, as many as his: 180, 220 and 83. For each of fifty combinations of sun, moon and planets, a couple has it or doesn’t. The chance is the same every time, about 1 in 22.'),
    h('p', null, 'He looked for the combination that turned up most often. Do the same.'),
    h('div', { class: 'actions' }, h('button', { type: 'button', class: 'main', onclick: () => open(0) }, 'Open the first packet')));
}
