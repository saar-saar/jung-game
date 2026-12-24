import { GRADES } from '../art/marks.ts';
import { LAKE_COLOURS, lakeMap, LYING, STANDING } from '../art/lake.ts';
import { PLAN, roomPlan, zoomOf } from '../art/plans.ts';
import type { Palette } from '../art/pixels.ts';
import { entries, life, source } from '../content.ts';
import { byChapter, lastYear, years } from '../life.ts';
import { excerpt, search, type Doc } from '../search.ts';
import { LEVELS, levelById } from '../world/levels.ts';
import { AREAS, WHERE, type Area, type Room, type Where } from '../world/rooms.ts';
import { h, openSheet } from './dom.ts';
import { marked } from './marked.ts';
import { cited, lifeBar, markImage } from './reader.ts';

/** What the panel shows. It outlives the panel, so that closing a page brings you back to where you were looking. */
export interface MapView { query: string; order: 'place' | 'life' | 'latest'; top: number; from?: string; /** The heading to open at. */ to?: string }
export const freshView = (order: MapView['order'] = 'place'): MapView => ({ query: '', order, top: 0 });

export interface Known {
  /** Entries read, the latest last. */
  read: string[];
  /** People and remarks met. */
  met: string[];
  /** The levels the visitor has been in. Until then the map only says that a room leads somewhere. */
  down: string[];
  /** How many things have been found on the path. */
  finds: number;
  here: { map: string; x: number; y: number };
}

const entryDoc = (id: string): Doc => {
  const e = entries.get(id)!;
  const used = [...new Set([...e.body, ...(e.since ? [e.since] : [])].flatMap((p) => p.cites.map((c) => c.s)))].map(source);
  return {
    key: id,
    title: e.title,
    parts: [
      ...e.body.map((p) => p.text), ...(e.since ? [e.since.text] : []), e.question,
      ...e.further.map((f) => `Read further: ${source(f.s).author}, ${source(f.s).title}. ${f.note}`),
      ...used.map((s) => `Source: ${s.author}, ${s.title}`),
    ],
  };
};
const speaker = (w: Where) => (w.spot.thing.kind === 'person' ? w.spot.thing.name : '');
const linesOf = (w: Where) => (w.spot.thing.kind === 'entry' ? '' : w.spot.thing.lines.join(' '));
const asideDoc = (key: string): Doc => ({ key, title: speaker(WHERE.get(key)!), parts: [linesOf(WHERE.get(key)!)] });
const isEntry = (key: string) => entries.has(key);
const short = (area: Area) => area.name.replace(', Zurich', '');
const roomName = ({ area, room }: Where) => (area.rooms.length > 1 ? `${short(area)}, ${room.name[0].toLowerCase()}${room.name.slice(1)}` : area.name);
const andList = (n: number[]) => (n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} and ${n.at(-1)}`);

export function openMap(view: MapView, known: Known, palette: Palette, touch: boolean, open: (id: string, terms: string[]) => void, openFinds: () => void, onClose: () => void) {
  const has = new Set([...known.read, ...known.met]);
  const areas = AREAS.filter((a) => !levelById(a.id) || known.down.includes(a.id));
  const at = (room: Room) => room.map === known.here.map && known.here.y >= room.from && known.here.y < room.from + room.rows.length;
  const hereArea = areas.find((a) => a.rooms.some(at));
  const docs = [...known.read].reverse().filter(isEntry).map(entryDoc).concat(known.met.filter((k) => WHERE.has(k)).map(asideDoc));
  const unread = [...entries.keys()].filter((id) => !has.has(id)).map(entryDoc);
  const mark = (id: string) => {
    const g = entries.get(id)!.grade;
    return [markImage(g, palette), h('span', { class: 'hidden' }, ` (${GRADES[g].name})`)];
  };
  const go = (id: string, terms: string[] = []) => { view.top = sheet.scrollTop; view.from = id; open(id, terms); };

  /* ---- the lake ---- */
  const goTo = (id: string) => {
    view.query = field.value = '';
    view.order = 'place';
    show();
    document.getElementById(id)?.scrollIntoView({ block: id.startsWith('down-') ? 'center' : 'start' });
  };
  const hereId = hereArea?.id;
  const spot = (id: string) => ['left', 'top'].map((side, i) => `--${side}:${(LYING.signs[id][i] / [LYING.w, LYING.h][i]) * 100}%;--${side}-up:${(STANDING.signs[id][i] / [STANDING.w, STANDING.h][i]) * 100}%`).join(';');
  const signs = new Map(areas.map((a) => {
    const { what, years: when } = life.places[a.id];
    return [a.id, h('button', { type: 'button', class: a.id === hereId ? 'here' : '', style: spot(a.id), onclick: () => goTo(`area-${a.id}`) },
      h('b', null, short(a)), a.id === hereId ? h('span', null, 'You are here') : what && h('span', null, what, when && h('i', null, `, ${when}`)))];
  }));
  // A dream nobody has had yet shows as a question mark. It leads to the place where it begins, which says in which room.
  const unknown = LEVELS.filter((l) => !known.down.includes(l.id)).map((l) => {
    const above = AREAS.find((a) => a.rooms.some((r) => r.down?.to === l.id))!;
    return h('button', { type: 'button', class: 'unknown', style: spot(l.id), 'aria-label': `Somewhere you haven’t been, by way of ${short(above)}`, onclick: () => goTo(`down-${l.id}`) }, 'How do I get there?');
  });
  const drawings = [LYING, STANDING].map((d, i) => {
    const canvas = lakeMap(d, known.here.map in d.you ? known.here.map : hereId, known.down).toCanvas(LAKE_COLOURS);
    canvas.className = i ? 'standing' : 'lying';
    canvas.setAttribute('aria-hidden', 'true');
    return canvas;
  });
  const lake = h('div', { class: 'lake', style: `--shape:${LYING.w / LYING.h};--shape-up:${STANDING.w / STANDING.h}` },
    h('div', { class: 'picture' }, drawings, h('div', { class: 'signs' }, [...signs.values()], unknown)));

  /* ---- place by place ---- */
  const roomBlock = (area: Area, room: Room) => {
    const here = at(room);
    const [cols, rows] = [room.rows[0].length, room.rows.length];
    const plan = roomPlan(room, here ? { x: known.here.x, y: known.here.y - room.from } : undefined).toCanvas(area.palette);
    const spots = room.entries.map((s, i) => h('span', {
      class: has.has(s.key) ? 'nr read' : 'nr', title: has.has(s.key) ? entries.get(s.key)!.title : 'Not read yet',
      style: `left:${((s.x + 0.5) / cols) * 100}%;top:${((s.y + 0.5) / rows) * 100}%`,
      onclick: has.has(s.key) && (() => go(s.key)),
    }, String(i + 1)));
    const way = room.down && !known.down.includes(room.down.to) ? room.down : undefined;
    if (way) spots.push(h('span', { class: 'nr read ask', style: `left:${((way.x + 0.5) / cols) * 100}%;top:${((way.y + 0.5) / rows) * 100}%` }, '?'));
    const missing = room.entries.flatMap((s, i) => (has.has(s.key) ? [] : [i + 1]));
    const asides = room.asides.filter((s) => has.has(s.key)).map((s) => WHERE.get(s.key)!);
    return h('div', { class: 'room' },
      h('div', { class: 'plan', 'aria-hidden': 'true', style: `width:${cols * PLAN * zoomOf(room)}px;${area.palette.map((c, i) => `--shade-${i}:${c}`).join(';')}` }, plan, spots),
      h('div', null,
        (area.rooms.length > 1 || here) && h('h4', null, area.rooms.length > 1 && h('span', null, room.name), here && h('span', { class: 'you' }, 'You are here')),
        room.entries.length > missing.length && h('ol', null, room.entries.flatMap((s, i) => (has.has(s.key)
          ? [h('li', null, h('button', { type: 'button', class: 'title', 'data-id': s.key, onclick: () => go(s.key) }, h('span', { class: 'nr read' }, String(i + 1)), h('span', null, entries.get(s.key)!.title), mark(s.key)))]
          : []))),
        missing.length > 0 && h('p', { class: 'quiet' }, `Not read yet: ${andList(missing)}`),
        way && h('p', { class: 'quiet way', id: `down-${way.to}` }, 'The question mark leads somewhere you haven’t been.'),
        asides.length > 0 && h('details', null, h('summary', null, 'Heard and noticed here'), asides.map((w) => h('p', null, speaker(w) && h('b', null, `${speaker(w)}: `), linesOf(w))))));
  };
  const byPlace = () => areas.map((a) => h('section', { id: `area-${a.id}` }, h('h3', null, a.name), h('div', { class: 'about-place' }, cited(life.places[a.id].body)), a.rooms.map((r) => roomBlock(a, r))));

  /* ---- year by year: what was going on, and which pages belong to it ---- */
  const byLife = () => byChapter(life, entries.values()).map(({ chapter: c, entries: all }) => {
    const missing = new Map<string, number>();
    for (const e of all) {
      if (has.has(e.id)) continue;
      const { area } = WHERE.get(e.id)!;
      const name = areas.includes(area) ? short(area) : 'somewhere you haven’t been';
      missing.set(name, (missing.get(name) ?? 0) + 1);
    }
    return h('section', { class: 'chapter', id: `life-${c.id}` },
      h('h3', null, h('span', { class: 'span' }, years([c.from, lastYear(life, c)])), ' ', c.title),
      lifeBar([c.from, lastYear(life, c)]),
      c.body.map(cited),
      h('ol', null, all.filter((e) => has.has(e.id)).map((e) => h('li', null, h('button', { type: 'button', class: 'title', 'data-id': e.id, onclick: () => go(e.id) },
        h('span', { class: 'year' }, years(e.when)), h('span', null, e.title), mark(e.id))))),
      missing.size > 0 && h('p', { class: 'quiet' }, `Not read yet: ${[...missing].map(([name, n]) => `${n} (${name})`).join(', ')}`));
  });

  /* ---- a plain list: the latest first, or whatever a search found ---- */
  const line = (key: string, terms: string[], text?: string | null) => {
    const w = WHERE.get(key)!;
    const cut = text && excerpt(text, terms);
    return h('li', null,
      isEntry(key)
        ? h('button', { type: 'button', class: 'title', 'data-id': key, onclick: () => go(key, terms) }, h('span', null, marked(entries.get(key)!.title, terms)), mark(key))
        : speaker(w) && h('b', null, marked(speaker(w), terms)),
      cut && h('p', null, marked(cut, terms)),
      h('p', { class: 'quiet' }, `${roomName(w)}${w.nr ? `, number ${w.nr}` : ''}`));
  };
  const latest = () => h('ul', { class: 'lines' }, [...known.read].reverse().filter(isEntry).map((id) => line(id, [])));
  const results = () => {
    const { hits, terms, all } = search(docs, view.query);
    for (const [id, sign] of signs) sign.classList.toggle('hit', hits.some((f) => WHERE.get(f.doc.key)!.area.id === id));
    const elsewhere = search(unread, view.query);
    const nudge = elsewhere.all && elsewhere.hits.length > 0;
    said.textContent = !terms.length ? ''
      : !hits.length ? (nudge ? 'Not in anything you’ve read so far, but it is in something you haven’t read yet.' : 'Not in anything you’ve read so far. Try fewer words, or a name.')
      : all ? `${hits.length === 1 ? 'One match' : `${hits.length} matches`}.${nudge ? ' There’s more in something you haven’t read yet.' : ''}`
      : `Nothing you’ve read has all of these words${nudge ? ', but something you haven’t read yet does' : ''}. These come closest.`;
    return h('ul', { class: 'lines' }, hits.map((f) => line(f.doc.key, terms, f.part)));
  };

  const list = h('div', { class: 'findings' });
  const said = h('p', { class: 'quiet', role: 'status' });
  const field = h('input', { type: 'search', id: 'find', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'search', oninput: () => { view.query = field.value; show(); } });
  // On a phone, make room for the results before the keyboard takes half the screen.
  if (touch) field.addEventListener('focus', () => find.scrollIntoView({ block: 'start' }));
  field.value = view.query;
  const orders = (['place', 'life', 'latest'] as const).map((o) => h('button', { type: 'button', 'data-order': o, onclick: () => { view.order = o; view.query = field.value = ''; show(); } }, { place: 'By place', life: 'By year', latest: 'Latest first' }[o]));
  const find = h('div', { class: 'find' }, h('label', { for: 'find' }, 'Search what you’ve read'), field, h('div', { role: 'group', 'aria-label': 'Order' }, orders));
  function show() {
    const looking = view.query.trim() !== '';
    said.textContent = !looking && !has.size ? 'Nothing yet. Whatever you read is kept here, so you can find it again.' : '';
    lake.classList.toggle('searching', looking);
    for (const b of orders) b.setAttribute('aria-pressed', String(!looking && b.dataset.order === view.order));
    list.replaceChildren(...(looking ? [results()] : view.order === 'latest' ? [latest()] : view.order === 'life' ? byLife() : byPlace()));
  }

  const sheet = openSheet('Map', 'map', () => [
    lake,
    h('h2', { class: 'hidden' }, 'Map'),
    find,
    known.finds > 0 && h('p', { class: 'quiet' }, 'On your path so far: ', h('button', { type: 'button', class: 'inline', onclick: () => { view.top = sheet.scrollTop; openFinds(); } }, known.finds === 1 ? 'one thing' : `${known.finds} things`), '.'),
    said, list,
  ], onClose);
  show();
  // Coming back from a page: the same spot, the same line.
  const from = view.from && sheet.querySelector<HTMLElement>(`[data-id="${view.from}"]`);
  if (from) from.focus({ preventScroll: true });
  else if (!touch) field.focus({ preventScroll: true });
  if (view.to) document.getElementById(view.to)?.scrollIntoView({ block: 'start' });
  else sheet.scrollTop = view.top;
  view.to = undefined;
}
