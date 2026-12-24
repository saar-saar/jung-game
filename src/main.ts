import './style.css';
import { EGA_SHADES } from './art/ega.ts';
import type { Palette } from './art/pixels.ts';
import { entries, life } from './content.ts';
import { Input } from './engine/input.ts';
import { empty, load, store } from './engine/save.ts';
import { actionFor, keyName, keysFor, learnNames, loadSettings, lookBelow, storeSettings, TEXT_SIZES, walkingKeys } from './engine/settings.ts';
import { cellOf } from './modes/body.ts';
import { SideView } from './modes/sideview.ts';
import { chapterOf } from './life.ts';
import { TopDown } from './modes/topdown.ts';
import { groundOf, wayOf } from './sound/ground.ts';
import { Sound } from './sound/sound.ts';
import { fitting, type Heard, metBefore, strayById } from './strays.ts';
import { openAbout } from './ui/about.ts';
import { openWordTest } from './ui/association.ts';
import { openPackets } from './ui/chance.ts';
import { sheetOpen, watchSheets } from './ui/dom.ts';
import { openFinds } from './ui/finds.ts';
import { freshView, openMap, type MapView } from './ui/map.ts';
import { openNotebook } from './ui/notebook.ts';
import { openEntry } from './ui/reader.ts';
import { openSettings } from './ui/settings.ts';
import type { Layer, Level } from './world/level.ts';
import { LEVELS, levelById } from './world/levels.ts';
import { PLACES } from './world/places.ts';
import { AREAS, keyFor, WHERE } from './world/rooms.ts';
import { type Ahead, isSight } from './world/types.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('view');
const ctx = canvas.getContext('2d')!;
const save = load();
const read = new Set(save.read);
const met = new Set(save.met);
const touch = matchMedia('(pointer: coarse)').matches;
const wantsCalm = matchMedia('(prefers-reduced-motion: reduce)');
const settings = loadSettings();
const sound = new Sound(settings);

let walking = false;
let under = false;
let talk: { key: string; lines: string[]; next: number } | null = null;
/** The thing on the path you're looking at, until you've said what you make of it. */
let choosing: string | null = null;
let lastPlace: string | undefined;
let mapView = freshView();
let shades: Palette;
let helpUntil = 0;
/** A phone or tablet may have a keyboard after all. */
let hasKeys = !touch;

const calm = () => settings.motion === 'less' || (settings.motion === 'device' && wantsCalm.matches);
const free = () => walking && !talk && !sheetOpen();
const persist = () => {
  save.read = [...read];
  save.met = [...met];
  const [x, y] = cellOf(below.body);
  save.at = under ? { map: below.level.id, x, y, facing: 'down' } : { map: world.map.id, x: world.x, y: world.y, facing: world.facing };
  store(save);
};
/** Called whenever a panel closes: put the player back in control. */
const back = () => { input.clear(); if (walking) canvas.focus(); };
const markFor = (id: string) => (id === 'life' ? (met.has('life') ? null : 'life') : read.has(id) ? null : entries.get(id)?.grade ?? null);
function paint(palette: Palette) {
  shades = palette;
  palette.forEach((c, i) => document.documentElement.style.setProperty(`--shade-${i}`, c));
}

const world = new TopDown(PLACES, {
  onThing: look,
  onArrive: (map, place) => { paint(place.palette); announce(map.name, place.id === lastPlace ? '' : placeLine(place.id)); lastPlace = place.id; hear(); persist(); },
  onStep: (tile) => sound.step(groundOf(tile)),
  onWay: (tile) => sound.effect(wayOf(tile)),
  onDescent: (to) => goBelow(levelById(to)!),
  onDrowsy: (on) => { if (!sheetOpen()) sound.hush(on ? 0.35 : 1); },
  markFor: (id) => markFor(id),
  get reducedMotion() { return calm(); },
}, save.at);
const below = new SideView(LEVELS[0], {
  onThing: look,
  onLayer: (layer) => { if (walking) announce(layer.name); hear(layer); },
  onStep: (ground) => sound.step(ground),
  onSound: (name) => sound.effect(name),
  onOut: (door) => { sound.effect('wake'); setUnder(false); world.arrive(door); world.wake(); },
  markFor: (id) => entries.get(id) && !read.has(id) ? entries.get(id)!.grade : null,
  get reducedMotion() { return calm(); },
});
const input = new Input(settings, { listening: () => walking && !sheetOpen(), jumps: () => under && !talk, act, notebook, map: () => showMap(freshView(mapView.order)), wake });
input.bindTouch($('cross'), $('act'), $('jump'));

/** Music and surroundings for wherever you are now. */
function hear(layer?: Layer) {
  const { air, sink } = layer ?? below.level.layers[0];
  sound.enter(under ? { tune: below.level.plan.tune, air, lower: sink } : { tune: world.place.tune, air: world.map.air ?? [] });
}
function setUnder(on: boolean) {
  under = on;
  document.body.classList.toggle('under', on);
  canvas.setAttribute('aria-label', on ? below.level.plan.about : 'The game world, seen from above');
  input.clear();
}
function goBelow(level: Level, at?: { x: number; y: number }) {
  below.level = level;
  setUnder(true);
  if (!save.down.includes(level.id)) save.down.push(level.id);
  paint(EGA_SHADES);
  below.enter(level, at);
  helpUntil = performance.now() + 12_000;
  if (!at) { sound.effect('down'); persist(); }
}
function wake() {
  if (!under || !walking) return;
  endTalk();
  below.leave(below.level.plan.wake);
}

function act() {
  // Pressing on doesn't choose for you.
  if (choosing) { if (document.activeElement?.parentElement?.id !== 'talk-choice') $('talk-yes').focus(); }
  else if (talk) say();
  else if (free()) (under ? below : world).act();
}
function look(thing: Ahead) {
  input.clear();
  if (thing.kind === 'entry') return openById(thing.id);
  if (thing.kind === 'life') { met.add('life'); persist(); return showMap({ ...freshView('life'), to: firstChapter(world.place.id) }); }
  if (thing.kind === 'stray') return find(thing.id);
  if (!isSight(thing)) return;
  $('talk-name').textContent = thing.kind === 'person' ? thing.name : '';
  talk = { key: keyFor(thing), lines: thing.lines, next: 0 };
  $('talk').classList.toggle('above', (under ? below : world).low);
  $('talk').hidden = false;
  say();
}
/** Something on the path. What it means is up to you. */
function find(id: string) {
  const stray = strayById(id)!;
  choosing = id;
  talk = { key: '', lines: [stray.line], next: 1 };
  $('talk-name').textContent = '';
  $('talk-line').textContent = `${stray.line} Does it mean anything that it’s lying here?`;
  $('talk-no').textContent = `It’s just ${stray.name}`;
  $('talk-next').hidden = true;
  $('talk-choice').hidden = false;
  $('talk').classList.toggle('above', world.low);
  $('talk').hidden = false;
  sound.murmur('', stray.line);
}
function settle(sign: boolean) {
  if (!choosing) return;
  const heard = everything();
  save.finds.push({ id: choosing, map: world.map.id, sign, met: metBefore(strayById(choosing)!, heard), fits: fitting(heard).length });
  world.stray = null;
  endTalk();
  if (save.finds.length === 1) {
    talk = { key: '', lines: ['You walk on. The map will remember what lay on your path, and what you said about it.'], next: 0 };
    $('talk').hidden = false;
    say();
  } else back();
  persist();
}
/** All you've read and heard so far, the latest first. */
const everything = (): Heard => [
  ...[...read].reverse().flatMap((id) => {
    const e = entries.get(id);
    return e ? [{ key: id, text: [e.title, ...e.body.map((p) => p.text), e.since?.text ?? '', e.unknown ?? '', e.question].join(' ') }] : [];
  }),
  ...[...met].reverse().flatMap((key) => {
    const thing = WHERE.get(key)?.spot.thing;
    return thing && thing.kind !== 'entry' ? [{ key, text: thing.lines.join(' ') }] : [];
  }),
];
function showFinds(done = back) {
  const name = (map: string) => AREAS.flatMap((a) => a.rooms).find((r) => r.map === map)?.name.replace(/^Outside$/, '') || AREAS.find((a) => a.rooms.some((r) => r.map === map))?.name || '';
  openFinds(save.finds, everything(), (map) => name(map).replace(/^Along/, 'along'), shades, (id) => openById(id, [], () => (sheetOpen() ? back() : showFinds(done))), (text) => { note(`${text}\n`); notebook(); }, done);
}
function endTalk() {
  talk = null;
  choosing = null;
  $('talk-choice').hidden = true;
  $('talk-next').hidden = false;
  $('talk').hidden = true;
}
function say() {
  if (!talk) return;
  if (talk.next === talk.lines.length) { endTalk(); return back(); }
  const line = talk.lines[talk.next++];
  $('talk-line').textContent = line;
  sound.murmur($('talk-name').textContent!, line);
  if (talk.next === talk.lines.length && talk.key) { met.add(talk.key); persist(); }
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
    finds: () => showFinds(),
    life: () => showMap({ ...freshView('life'), to: `life-${chapterOf(life, entry.when[0]).id}` }),
  }, done, terms);
}
function showMap(view: MapView) {
  mapView = view;
  const [x, y] = cellOf(below.body);
  const known = {
    read: [...read], met: [...met],
    // Saves from before the map kept no note of having been below, but having read something there proves it.
    down: LEVELS.map((l) => l.id).filter((id) => save.down.includes(id) || [...read].some((r) => WHERE.get(r)?.area.id === id)),
    finds: save.finds.length,
    here: under ? { map: below.level.id, x, y } : { map: world.map.id, x: world.x, y: world.y },
  };
  // A page opened from the map leads back to it, unless something else has opened in the meantime.
  openMap(view, known, shades, touch, (id, terms) => openById(id, terms, () => (sheetOpen() ? back() : showMap(view))), () => showFinds(() => (sheetOpen() ? back() : showMap(view))), back);
}
function note(text: string) {
  save.notebook = `${save.notebook.trimEnd()}${save.notebook.trim() ? '\n\n' : ''}${text}`;
  persist();
}
function notebook() {
  openNotebook(() => save.notebook, (t) => { save.notebook = t; persist(); }, back);
}
/** What a place was to Jung, and when. */
function placeLine(id: string) {
  const p = life.places[id];
  return p?.years ? `${p.what}, ${p.years}` : '';
}
/** Where to open his life from a board: the time he came to this place. */
const firstChapter = (place: string) => `life-${chapterOf(life, parseInt(life.places[place]?.years?.match(/\d{4}/)?.[0] ?? '1875', 10)).id}`;
function announce(text: string, more = '') {
  const el = $('where');
  el.replaceChildren(text);
  if (more) { const small = document.createElement('small'); small.textContent = more; el.append(small); }
  el.classList.toggle('long', !!more);
  el.classList.remove('shown');
  void el.offsetWidth; // restart the animation
  el.classList.add('shown');
}
const walkers = () => walkingKeys(settings)!.replace(/^a/, 'A');
/** What the keys do down here, until it's no longer news, and a nudge beside anything you can look at. */
function prompt(now: number) {
  let text = '';
  if (under && free() && !below.busy) {
    if (below.ahead()) text = hasKeys ? `${keyName(lookBelow(settings.keys)!, settings.names)} to look` : 'Tap Look';
    else if (now < helpUntil) text = hasKeys ? `${walkers()} walk and climb. ${keyName(settings.keys.jump[0], settings.names)} jumps. Escape wakes you up.` : 'The cross walks and climbs.';
  }
  const el = $('prompt');
  if (el.textContent !== text) el.textContent = text;
  el.hidden = !text;
}

$('talk-next').addEventListener('click', act);
$('talk-yes').addEventListener('click', () => settle(true));
$('talk-no').addEventListener('click', () => settle(false));
addEventListener('keydown', (e) => {
  if (!choosing || sheetOpen()) return;
  const action = actionFor(settings.keys, e.code, false);
  if (action === 'left' || action === 'up') $('talk-yes').focus();
  if (action === 'right' || action === 'down') $('talk-no').focus();
});
$('wake').addEventListener('click', wake);
$('open-map').addEventListener('click', () => showMap(freshView(mapView.order)));
$('open-notebook').addEventListener('click', notebook);
$('open-about').addEventListener('click', about);
$('open-settings').addEventListener('click', preferences);
function about() {
  openAbout(shades, settings, hasKeys, {
    startOver() {
      removeEventListener('pagehide', persist); // or leaving the page would put everything back
      store(empty());
      location.reload();
    },
    settings: preferences,
  }, back);
}
function preferences() {
  openSettings(settings, hasKeys, { changed: () => { storeSettings(settings); apply(); sound.volumes(); }, sample: () => sound.effect('door'), about }, back);
}
/** Puts the settings to use, except the sound, which has to wait for a click. */
function apply() {
  const root = document.documentElement;
  root.style.setProperty('--text', String(TEXT_SIZES[settings.text]));
  root.classList.toggle('large', settings.text > 1);
  root.classList.toggle('calm', calm());
  $('sound').textContent = settings.sound ? 'Sound is on' : 'Sound is off';
  $('sound').setAttribute('aria-pressed', String(settings.sound));
  $('controls-hint').textContent = !hasKeys
    ? `Slide your thumb on the cross to walk. Tap Look when you’re ${under ? 'beside' : 'facing'} something.`
    : under ? `${walkers()} to walk and climb, ${keyName(settings.keys.jump[0], settings.names)} to jump, ${keyName(lookBelow(settings.keys)!, settings.names)} to look.`
      : `${walkers()} to walk, ${keysFor(settings, 'look')} to look at what you’re facing.`;
}
$('sound').addEventListener('click', () => { settings.sound = !settings.sound; storeSettings(settings); apply(); sound.volumes(); });
wantsCalm.addEventListener('change', apply);
watchSheets((label) => {
  // Reading goes over the music. The word test measures time, so nothing may sound there. The settings are for listening.
  sound.hush(label === null || label === 'Settings' ? 1 : label === 'Word test' ? 0 : 0.35);
  if (label !== 'Word test') sound.effect(label === null ? 'close' : 'open');
});
if (save.at) $('start').textContent = 'Keep walking';
$('start').addEventListener('click', () => {
  $('title').hidden = true;
  document.body.classList.add('walking');
  walking = true;
  world.lookAt = null;
  helpUntil = performance.now() + 12_000;
  sound.begin();
  canvas.focus();
  lastPlace = under ? below.level.id : world.place.id;
  announce(under ? below.level.plan.name : world.map.name, placeLine(lastPlace));
});

const asleep = levelById(save.at?.map);
if (asleep) { goBelow(asleep, save.at); below.show(); }
else {
  paint(world.place.palette);
  // Outdoors, the title shows the front of the place you last walked in.
  const front = world.place.front;
  if (front?.map === world.map.id) world.lookAt = front.at;
}
hear();
apply();
void learnNames(settings.names).then(apply);
// Some browsers stop the sound when you leave, and only let it go on after a tap or a key.
for (const type of ['pointerdown', 'keydown'] as const) addEventListener(type, () => { if (walking) sound.begin(); });
addEventListener('keydown', (e) => { if (e.code && !sheetOpen()) hasKeys = true; });
canvas.tabIndex = -1;
canvas.addEventListener('pointerdown', () => { if (talk) act(); });
addEventListener('pagehide', persist);

/** Whole-number zoom keeps every pixel square; the view grows with the window instead of being letterboxed. */
function fit() {
  const { clientWidth: w, clientHeight: h } = $('stage');
  const zoom = Math.max(2, Math.floor(Math.min(w / 300, h / 180)));
  canvas.width = Math.ceil(w / zoom);
  canvas.height = Math.ceil(h / zoom);
  // The buttons at the top take more room on a phone, below ground, and with larger text.
  const bar = Math.ceil($('corner').getBoundingClientRect().bottom - $('stage').getBoundingClientRect().top);
  document.documentElement.style.setProperty('--bar', `${bar}px`);
  world.headroom = below.headroom = Math.ceil((bar + 10) / zoom);
  canvas.style.width = `${canvas.width * zoom}px`;
  canvas.style.height = `${canvas.height * zoom}px`;
}
const watcher = new ResizeObserver(fit);
watcher.observe($('stage'));
watcher.observe($('corner'));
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
    at.at = `${below.level.id}:${cellOf(body).join()}:${body.facing > 0 ? 'right' : 'left'}:${still ? 'still' : 'moving'}`;
  } else {
    world.update(dt, free() ? input.direction : null, free());
    world.draw(ctx, canvas.width, canvas.height);
    at.at = `${world.map.id}:${world.x},${world.y}:${world.facing}:${world.busy ? 'moving' : 'still'}`;
  }
  at.sound = sound.report;
  prompt(now);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
