import './style.css';
import { entries } from './content.ts';
import { Input } from './engine/input.ts';
import { load, store } from './engine/save.ts';
import { TopDown } from './modes/topdown.ts';
import { openAbout } from './ui/about.ts';
import { openWordTest } from './ui/association.ts';
import { sheetOpen } from './ui/dom.ts';
import { openNotebook } from './ui/notebook.ts';
import { openEntry } from './ui/reader.ts';
import { burgholzli } from './world/burgholzli.ts';
import type { Thing } from './world/types.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const place = burgholzli;
const canvas = $<HTMLCanvasElement>('view');
const ctx = canvas.getContext('2d')!;
const save = load();
const read = new Set(save.read);
let walking = false;
let talk: { lines: string[]; next: number } | null = null;

place.palette.forEach((c, i) => document.documentElement.style.setProperty(`--shade-${i}`, c));

const free = () => walking && !talk && !sheetOpen();
const persist = () => {
  save.read = [...read];
  save.at = { map: world.map.id, x: world.x, y: world.y, facing: world.facing };
  store(save);
};
/** Called whenever a panel closes: put the player back in control. */
const back = () => { input.clear(); if (walking) canvas.focus(); };

const world = new TopDown(place, {
  onThing: look,
  onArrive: (map) => { announce(map.name); persist(); },
  markFor: (id) => (read.has(id) ? null : entries.get(id)?.grade ?? null),
  reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
}, save.at);

const input = new Input(() => walking && !sheetOpen(), act, notebook);
input.bindTouch($('cross'), $('act'), act);

function act() {
  if (talk) say();
  else if (free()) world.act();
}
function look(thing: Thing) {
  input.clear();
  if (thing.kind === 'entry') return openById(thing.id);
  if (thing.kind === 'door') return;
  $('talk-name').textContent = thing.kind === 'person' ? thing.name : '';
  talk = { lines: thing.lines, next: 0 };
  $('talk').classList.toggle('above', world.low);
  $('talk').hidden = false;
  say();
}
function say() {
  if (!talk) return;
  if (talk.next === talk.lines.length) {
    talk = null;
    $('talk').hidden = true;
    return back();
  }
  $('talk-line').textContent = talk.lines[talk.next++];
  $('talk-next').textContent = talk.next === talk.lines.length ? 'Walk on' : 'Next';
}
function openById(id: string) {
  const entry = entries.get(id)!;
  read.add(id);
  persist();
  openEntry(entry, place.palette, {
    write: () => { note(`${entry.title}\n${entry.question}\n`); notebook(); },
    test: () => openWordTest((text) => { note(`${text}\n`); notebook(); }, back),
  }, back);
}
function note(text: string) {
  save.notebook = `${save.notebook.trimEnd()}${save.notebook.trim() ? '\n\n' : ''}${text}`;
  persist();
}
function notebook() {
  openNotebook(() => save.notebook, (t) => { save.notebook = t; persist(); }, back);
}
function announce(text: string) {
  const el = $('where');
  el.textContent = text;
  el.classList.remove('shown');
  void el.offsetWidth; // restart the animation
  el.classList.add('shown');
}

$('talk-next').addEventListener('click', act);
$('open-notebook').addEventListener('click', notebook);
$('open-about').addEventListener('click', () => openAbout(place.palette, () => {
  store({ read: [], notebook: '' });
  location.reload();
}, back));
const touch = matchMedia('(pointer: coarse)').matches;
$('controls-hint').textContent = touch ? 'Slide your thumb on the cross to walk. Tap Look when you’re facing something.' : 'Arrow keys to walk, Space to look at what you’re facing.';
if (save.at) $('start').textContent = 'Keep walking';
$('start').addEventListener('click', () => {
  $('title').hidden = true;
  document.body.classList.add('walking');
  walking = true;
  world.lookAt = null;
  canvas.focus();
  announce(world.map.name);
});
// The title shows the front of the building, wherever you last stood.
if (world.map.id === 'grounds') world.lookAt = [place.start.x, 1.5];
canvas.tabIndex = -1;
canvas.addEventListener('pointerdown', () => { if (talk) act(); });
addEventListener('pagehide', persist);

/** Whole-number zoom keeps every pixel square; the view grows with the window instead of being letterboxed. */
function fit() {
  const { clientWidth: w, clientHeight: h } = $('stage');
  const zoom = Math.max(2, Math.floor(Math.min(w / 300, h / 180)));
  canvas.width = Math.ceil(w / zoom);
  canvas.height = Math.ceil(h / zoom);
  world.headroom = Math.ceil(64 / zoom);
  canvas.style.width = `${canvas.width * zoom}px`;
  canvas.style.height = `${canvas.height * zoom}px`;
}
new ResizeObserver(fit).observe($('stage'));
fit();

let last = performance.now();
function tick(now: number) {
  const dt = Math.min(50, now - last);
  last = now;
  world.update(dt, free() ? input.direction : null);
  world.draw(ctx, canvas.width, canvas.height);
  document.documentElement.dataset.at = `${world.map.id}:${world.x},${world.y}:${world.facing}:${world.busy ? 'moving' : 'still'}`;
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
