import './style.css';
import { EGA_SHADES } from './art/ega.ts';
import type { Palette } from './art/pixels.ts';
import { entries } from './content.ts';
import { Input } from './engine/input.ts';
import { empty, load, store } from './engine/save.ts';
import { cellOf } from './modes/body.ts';
import { SideView } from './modes/sideview.ts';
import { TopDown } from './modes/topdown.ts';
import { openAbout } from './ui/about.ts';
import { openWordTest } from './ui/association.ts';
import { openPackets } from './ui/chance.ts';
import { sheetOpen } from './ui/dom.ts';
import { freshView, openMap, type MapView } from './ui/map.ts';
import { openNotebook } from './ui/notebook.ts';
import { openEntry } from './ui/reader.ts';
import { PLACES } from './world/places.ts';
import { BELOW, keyFor, WHERE } from './world/rooms.ts';
import type { Sight } from './world/types.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('view');
const ctx = canvas.getContext('2d')!;
const save = load();
const read = new Set(save.read);
const met = new Set(save.met);
const touch = matchMedia('(pointer: coarse)').matches;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HATCH = { map: 'boathouse', mark: '0', facing: 'down' } as const;

let walking = false;
let under = false;
let talk: { key: string; lines: string[]; next: number } | null = null;
let mapView = freshView();
let shades: Palette;
let helpUntil = 0;

const free = () => walking && !talk && !sheetOpen();
const persist = () => {
  save.read = [...read];
  save.met = [...met];
  const [x, y] = cellOf(below.body);
  save.at = under ? { map: BELOW, x, y, facing: 'down' } : { map: world.map.id, x: world.x, y: world.y, facing: world.facing };
  store(save);
};
/** Called whenever a panel closes: put the player back in control. */
const back = () => { input.clear(); if (walking) canvas.focus(); };
const markFor = (id: string) => (read.has(id) ? null : entries.get(id)?.grade ?? null);
function paint(palette: Palette) {
  shades = palette;
  palette.forEach((c, i) => document.documentElement.style.setProperty(`--shade-${i}`, c));
}

const world = new TopDown(PLACES, {
  onThing: look,
  onArrive: (map, place) => { paint(place.palette); announce(map.name); persist(); },
  onDescent: () => goBelow(),
  markFor,
  reducedMotion,
}, save.at);
const below = new SideView({
  onThing: look,
  onLayer: (layer) => { if (walking) announce(layer.name); },
  onOut: (door) => { setUnder(false); world.arrive(door); world.wake(); },
  markFor,
  reducedMotion,
});
const input = new Input({ listening: () => walking && !sheetOpen(), jumps: () => under && !talk, act, notebook, map: () => showMap(freshView(mapView.order)), wake });
input.bindTouch($('cross'), $('act'), $('jump'));

function setUnder(on: boolean) {
  under = on;
  document.body.classList.toggle('under', on);
  canvas.setAttribute('aria-label', on ? 'The descent, seen from the side' : 'The game world, seen from above');
  input.clear();
}
function goBelow(at?: { x: number; y: number }) {
  setUnder(true);
  save.down = true;
  paint(EGA_SHADES);
  below.enter(at);
  helpUntil = performance.now() + 12_000;
  if (!at) persist();
}
function wake() {
  if (!under || !walking) return;
  endTalk();
  below.leave({ kind: 'door', ...HATCH });
}

function act() {
  if (talk) say();
  else if (free()) (under ? below : world).act();
}
function look(thing: Sight) {
  input.clear();
  if (thing.kind === 'entry') return openById(thing.id);
  $('talk-name').textContent = thing.kind === 'person' ? thing.name : '';
  talk = { key: keyFor(thing), lines: thing.lines, next: 0 };
  $('talk').classList.toggle('above', (under ? below : world).low);
  $('talk').hidden = false;
  say();
}
function endTalk() {
  talk = null;
  $('talk').hidden = true;
}
function say() {
  if (!talk) return;
  if (talk.next === talk.lines.length) { endTalk(); return back(); }
  $('talk-line').textContent = talk.lines[talk.next++];
  if (talk.next === talk.lines.length) { met.add(talk.key); persist(); }
  $('talk-next').textContent = talk.next === talk.lines.length ? 'Walk on' : 'Next';
}
/** "terms" are the words that led here from the map, and "done" is what closing the page brings back. */
function openById(id: string, terms: string[] = [], done = back) {
  const entry = entries.get(id)!;
  read.delete(id); // so that the latest comes last
  read.add(id);
  persist();
  const keep = (text: string) => { note(`${text}\n`); notebook(); };
  openEntry(entry, shades, {
    write: () => keep(`${entry.title}\n${entry.question}`),
    test: () => openWordTest(keep, back),
    chance: () => openPackets(keep, back),
  }, done, terms);
}
function showMap(view: MapView) {
  mapView = view;
  const [x, y] = cellOf(below.body);
  const known = {
    read: [...read], met: [...met],
    // Saves from before the map kept no note of having been below, but having read something there proves it.
    down: save.down || [...read].some((id) => WHERE.get(id)?.area.id === BELOW),
    here: under ? { map: BELOW, x, y } : { map: world.map.id, x: world.x, y: world.y },
  };
  // A page opened from the map leads back to it, unless something else has opened in the meantime.
  openMap(view, known, shades, touch, (id, terms) => openById(id, terms, () => (sheetOpen() ? back() : showMap(view))), back);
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
/** What the keys do down here, until it's no longer news, and a nudge beside anything you can look at. */
function prompt(now: number) {
  let text = '';
  if (under && free() && !below.busy) {
    if (below.ahead()) text = touch ? 'Tap Look' : 'Enter to look';
    else if (now < helpUntil) text = touch ? 'The cross walks and climbs.' : 'Arrows walk and climb. Space jumps. Escape wakes you up.';
  }
  const el = $('prompt');
  if (el.textContent !== text) el.textContent = text;
  el.hidden = !text;
}

$('talk-next').addEventListener('click', act);
$('wake').addEventListener('click', wake);
$('open-map').addEventListener('click', () => showMap(freshView(mapView.order)));
$('open-notebook').addEventListener('click', notebook);
$('open-about').addEventListener('click', () => openAbout(shades, () => {
  removeEventListener('pagehide', persist); // or leaving the page would put everything back
  store(empty());
  location.reload();
}, back));
if (save.at) $('start').textContent = 'Keep walking';
$('start').addEventListener('click', () => {
  $('title').hidden = true;
  document.body.classList.add('walking');
  walking = true;
  world.lookAt = null;
  helpUntil = performance.now() + 12_000;
  canvas.focus();
  announce(under ? 'The descent' : world.map.name);
});

if (save.at?.map === BELOW) { goBelow(save.at); below.show(); }
else {
  paint(world.place.palette);
  // Outdoors, the title shows the front of the place you last walked in.
  const front = world.place.front;
  if (front?.map === world.map.id) world.lookAt = front.at;
}
$('controls-hint').textContent = touch
  ? `Slide your thumb on the cross to walk. Tap Look when you’re ${under ? 'beside' : 'facing'} something.`
  : under ? 'Arrow keys to walk and climb, Space to jump, Enter to look.' : 'Arrow keys to walk, Space to look at what you’re facing.';
canvas.tabIndex = -1;
canvas.addEventListener('pointerdown', () => { if (talk) act(); });
addEventListener('pagehide', persist);

/** Whole-number zoom keeps every pixel square; the view grows with the window instead of being letterboxed. */
function fit() {
  const { clientWidth: w, clientHeight: h } = $('stage');
  const zoom = Math.max(2, Math.floor(Math.min(w / 300, h / 180)));
  canvas.width = Math.ceil(w / zoom);
  canvas.height = Math.ceil(h / zoom);
  world.headroom = below.headroom = Math.ceil(64 / zoom);
  canvas.style.width = `${canvas.width * zoom}px`;
  canvas.style.height = `${canvas.height * zoom}px`;
}
new ResizeObserver(fit).observe($('stage'));
fit();

let last = performance.now();
function tick(now: number) {
  const dt = Math.min(50, now - last);
  last = now;
  const at = document.documentElement.dataset;
  if (under) {
    if (walking) below.update(dt, free() ? input.all : input.nothing);
    below.draw(ctx, canvas.width, canvas.height);
    const { body } = below;
    const still = !below.busy && Math.abs(body.vx) < 1 && (body.ground || body.climbing);
    at.at = `${BELOW}:${cellOf(body).join()}:${body.facing > 0 ? 'right' : 'left'}:${still ? 'still' : 'moving'}`;
  } else {
    world.update(dt, free() ? input.direction : null);
    world.draw(ctx, canvas.width, canvas.height);
    at.at = `${world.map.id}:${world.x},${world.y}:${world.facing}:${world.busy ? 'moving' : 'still'}`;
  }
  prompt(now);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
