import { type Answer, recalledCorrectly, summarise, WORDS } from '../association.ts';
import { h, openSheet } from './dom.ts';

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

/** The word test. It measures and shows; it does not say what anything means. */
export function openWordTest(keep: (text: string) => void, onClose: () => void) {
  const answers: Answer[] = [];
  const body = h('div', { class: 'test' });
  const show = (...nodes: (Node | string)[]) => body.replaceChildren(...nodes);

  /** One word on screen, one line to type in. Reports the reply and how long it took to begin typing it. */
  const ask = (word: string, note: string, progress: string, done: (reply: string, ms: number) => void) => {
    let shownAt = 0;
    let began = 0;
    const input = h('input', {
      type: 'text', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', enterkeyhint: 'next', 'aria-label': `${note} ${word}`,
      oninput: () => { if (!began && input.value.trim()) began = performance.now(); },
    });
    const finish = () => done(input.value.trim(), Math.max(0, (began || performance.now()) - shownAt));
    show(
      h('p', { class: 'note' }, note),
      h('p', { class: 'word' }, word),
      h('form', { onsubmit: (e: Event) => { e.preventDefault(); if (input.value.trim()) finish(); } },
        input, h('button', { type: 'submit', class: 'main' }, 'Next'),
        h('button', { type: 'button', onclick: () => { input.value = ''; finish(); } }, 'Nothing comes')),
      h('p', { class: 'progress' }, progress));
    input.focus();
    // Start the clock when the word is actually painted, not when it was added to the page.
    requestAnimationFrame(() => requestAnimationFrame(() => { shownAt = performance.now(); }));
  };

  const first = (i: number) => {
    if (i === WORDS.length) return between();
    ask(WORDS[i], 'The first word that comes:', `${i + 1} of ${WORDS.length}`, (reply, ms) => { answers.push({ word: WORDS[i], reply, ms }); first(i + 1); });
  };
  const between = () => {
    const given = answers.filter((a) => a.reply);
    if (!given.length) return show(h('h2', null, 'Nothing came'), h('p', null, 'You left every word unanswered, so there is nothing to measure. That is allowed.'));
    const go = h('button', { type: 'button', class: 'main', onclick: () => again(given, 0) }, 'Go on');
    show(h('h2', null, 'Once more, without the hurry'), h('p', null, 'Jung now went through the list a second time and asked people to repeat what they had answered. Take as long as you like. If you’ve forgotten, say so.'), go);
    go.focus();
  };
  const again = (given: Answer[], i: number) => {
    if (i === given.length) return result();
    ask(given[i].word, 'What did you answer to:', `${i + 1} of ${given.length}`, (reply) => { given[i].recalled = reply; again(given, i + 1); });
  };
  const result = () => {
    const s = summarise(answers);
    const width = (ms: number) => `${Math.max(1, (ms / s.longest) * 100).toFixed(1)}%`;
    const heading = h('h2', { tabindex: '-1' }, 'Your answers');
    show(
      heading,
      h('p', null, `Your middle time was ${seconds(s.middle)}. Jung’s volunteers averaged 1.8 seconds, but they spoke and you typed, so the two can’t be compared. Compare yourself only with yourself.`),
      h('table', { class: 'times' },
        h('caption', null, `Time before you began each answer. The line marks your middle time, ${seconds(s.middle)}.`),
        h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Word'), h('th', { scope: 'col' }, 'Your answer'), h('th', { scope: 'col' }, 'Time'), h('th', { scope: 'col', class: 'wide' }, h('span', { class: 'hidden' }, 'Bar')))),
        h('tbody', null, answers.map((a) => {
          const slow = s.slow.has(a);
          const changed = s.changed.includes(a);
          return h('tr', { class: slow ? 'slow' : '' },
            h('th', { scope: 'row' }, a.word),
            h('td', null, a.reply || h('i', null, 'nothing came'), changed && h('small', null, a.recalled ? `then: ${a.recalled}` : 'then: forgotten')),
            h('td', { class: 'num' }, a.reply ? seconds(a.ms) : ''),
            h('td', { class: 'wide', style: `--middle:${width(s.middle)}` }, a.reply ? h('div', { class: 'bar', style: `width:${width(a.ms)}` }) : null));
        }))),
      h('h3', null, 'What this does and doesn’t tell you'),
      h('p', null, 'The dark bars are your slowest five. Jung was stricter: he counted every time above a person’s own middle value as delayed, which by simple arithmetic is about half of anyone’s answers. He took delays and changed answers as signs that a word had touched something.'),
      h('p', null, 'They can also mean a long word, a second language, a stiff keyboard or a noise in the street. This page can’t tell the difference, and nobody else can from this alone. You may have a guess.'),
      h('p', { class: 'question' }, 'Look at the dark ones. Is there one you would skip over if someone were reading along?'),
      h('div', { class: 'actions' }, h('button', { type: 'button', class: 'main', onclick: () => keep(asText(s.middle)) }, 'Copy into my notebook')),
      h('p', { class: 'status' }, 'Unless you do that, these answers are gone when you close this.'));
    heading.focus();
    body.closest('dialog')!.scrollTop = 0;
  };
  const asText = (middle: number) => [
    `Word test. Middle time ${seconds(middle)}.`,
    ...answers.map((a) => `${a.word}: ${a.reply || '(nothing came)'}${a.reply ? `, ${seconds(a.ms)}` : ''}${a.recalled !== undefined && !recalledCorrectly(a) ? `, then: ${a.recalled || 'forgotten'}` : ''}`),
  ].join('\n');

  const begin = h('button', { type: 'button', class: 'main', onclick: () => first(0) }, 'Start the test');
  openSheet('Word test', 'word-test', () => [body], onClose);
  show(
    h('h2', null, 'Sit down'),
    h('p', null, `You’ll see ${WORDS.length} words from Jung’s list of a hundred, one at a time. Type the first word that comes to you, whatever it is, and press Enter. The watch stops at your first letter.`),
    h('p', null, 'Afterwards you’ll see your own times. You won’t get a diagnosis or an interpretation, and nothing leaves this browser. The list includes words such as “dead” and “family”. You can stop whenever you want.'),
    begin);
  begin.focus();
}
