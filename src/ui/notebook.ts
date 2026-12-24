import { canSave } from '../engine/save.ts';
import { h, openSheet } from './dom.ts';

export function openNotebook(get: () => string, set: (text: string) => void, onClose: () => void) {
  const status = h('p', { class: 'status', role: 'status' });
  const kept = () => (canSave ? 'Kept in this browser only. Nobody else can see it.' : 'This browser isn’t letting the game save. Copy your notes before you leave.');
  const area = h('textarea', { id: 'notes', rows: 14, spellcheck: 'false', oninput: () => { set(area.value); status.textContent = kept(); } });
  area.value = get();
  status.textContent = kept();
  openSheet('Notebook', 'notebook', () => [
    h('h2', null, h('label', { for: 'notes' }, 'Notebook')),
    area,
    h('div', { class: 'actions' },
      h('button', { type: 'button', onclick: () => {
        const url = URL.createObjectURL(new Blob([area.value], { type: 'text/plain' }));
        h('a', { href: url, download: 'seeweg-notebook.txt' }).click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } }, 'Save as text file'),
      h('button', { type: 'button', onclick: async () => {
        try { await navigator.clipboard.writeText(area.value); status.textContent = 'Copied.'; }
        catch { area.select(); status.textContent = 'Couldn’t copy by itself. The text is selected, so you can copy it now.'; }
      } }, 'Copy')),
    status,
  ], onClose);
  area.focus();
  area.setSelectionRange(area.value.length, area.value.length);
  area.scrollTop = area.scrollHeight;
}
