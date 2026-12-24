/** Everything drawn in the levels seen from the side. Our own drawings: nothing here copies or imitates the plates of the Red Book. */
import type { Level, Look } from '../world/level.ts';
import { HEX } from './ega.ts';
import { Pixels } from './pixels.ts';

const T = 16;
const P = (w: number, h: number) => new Pixels(w, h);
/** Repeatable scatter: the same square always gets the same number between 0 and 1. */
const chance = (x: number, y: number, salt = 0) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
const paste = (to: Pixels, from: Pixels, ox: number, oy: number) => {
  from.data.forEach((c, i) => { if (c >= 0) to.set(ox + (i % from.w), oy + Math.floor(i / from.w), c); });
  return to;
};

/* ---------- the visitor ---------- */
const HEAD = ['.....000000.....', '....08888880....', '...0888888880...', '...0888666660...', '...0886606060...', '...0886666660...', '....066666660...', '.....0666660....', '......0ff0......'];
const COAT = {
  still: ['....0999f990....', '...099999f990...', '..0999999f9990..', '..0990999f0990..', '..0990999f0990..', '..0660999f0660..', '...009999f900...', '....01111110....'],
  swing: ['....0999f990....', '...099999f990...', '..09999999f990..', '..0999099f0990..', '.0990.0999f0990.', '.0660.0999f0660.', '..00.09999f000..', '....01111110....'],
  raised: ['.066999f99660...', '.0990999f0990...', '..09999999990...', '...099999f90....', '...099999f90....', '...099999f90....', '...099999f90....', '....01111110....'],
};
const LEGS = {
  stand: ['....07700770....', '....07700770....', '....07700770....', '....07700770....', '...0444004440...', '...0000000000...'],
  strideA: ['....07700770....', '...077000770....', '..0770..07770...', '.0770....0770...', '.0444....04440..', '..000.....0000..'],
  strideB: ['....077077 0....'.replace(' ', '0'), '.....0770770....', '.....0777770....', '....0770770.....', '....04440440....', '.....0000000....'],
  tucked: ['....07700770....', '...077007700....', '...0770.0770....', '....04440444....', '.....000.000....', '................'],
};
const BACK = {
  climbA: ['.....000000.....', '.06608888880....', '.0990888888806..', '.09908888888090.', '.09908888888090.', '..0999888889990.', '..0999999999990.', '...0999999999 0.'.replace(' ', '0'), '....09999990....', '....09999990....', '....09999990....', '....09999990....', '....09999990....', '....09999990....', '....09999990....', '....01111110....', '....07700770....', '....07700770....', '....07700770....', '...0444007700...', '...000000770....', '........04440...', '........00000...', '................'],
};
export const VISITOR_PARTS = { HEAD, ...COAT, ...LEGS, ...BACK };
export type Pose = 'stand' | 'strideA' | 'strideB' | 'jump' | 'climbA' | 'climbB';
export function visitor(pose: Pose): Pixels {
  const p = P(16, 24);
  if (pose === 'climbA') return p.stamp(BACK.climbA, HEX);
  if (pose === 'climbB') return visitor('climbA').mirrored();
  const [coat, legs] = pose === 'stand' ? [COAT.still, LEGS.stand] : pose === 'jump' ? [COAT.raised, LEGS.tucked] : [COAT.swing, LEGS[pose]];
  return p.stamp(HEAD, HEX, 0, 1).stamp(coat, HEX, 0, 10).stamp(legs, HEX, 0, 18);
}

/* ---------- figures, standing on their bottom edge ---------- */
const FIGURES = {
  mask: () => P(34, 40).rect(15, 26, 4, 14, 6).rect(15, 26, 1, 14, 14).rect(8, 37, 18, 3, 6).rect(8, 37, 18, 1, 14)
    .rect(2, 6, 3, 22, 4).rect(29, 6, 3, 22, 4).rect(3, 26, 1, 5, 12).rect(30, 26, 1, 5, 12)
    .oval(17, 15, 13, 15, 0).oval(17, 15, 12, 14, 15).oval(21, 16, 8, 12, 7).oval(16, 15, 10, 13, 15)
    .oval(12, 12, 3, 2.4, 0).oval(22, 12, 3, 2.4, 0).rect(16, 13, 2, 6, 7).rect(16, 19, 3, 1, 8)
    .stamp(['4..........4', '44........44', '.444....444.', '...444444...'], HEX, 11, 21).rect(9, 8, 5, 1, 8).rect(20, 8, 5, 1, 8).oval(9, 18, 2, 1.6, 12).oval(25, 18, 2, 1.6, 12),
  hero: () => P(32, 50).rect(4, 38, 24, 12, 7).rect(4, 38, 24, 2, 15).rect(26, 40, 2, 10, 8).rect(4, 48, 24, 2, 8).rect(9, 42, 14, 4, 8)
    // the figure itself, in old bronze, with a crack through the middle
    .stamp([
      '........................f.', '.......................ff.', '......................7f..', '.....................7f...', '....................7f....', '.......0000........7f.....',
      '......0bbbb0......7f......', '.....0bbbbbb0....e0.......', '.....03b0b0b0...0330......', '......0bbbb0...03b0.......', '.....003bb300.03b0........', '....03333bbb303b0.........',
      '...0333333bbb3b0..........', '...03303333bbb0...........', '...0330333bbb0............', '...0330e3e3eb0............', '...0330033bb0.............', '...0b0.0333b0.............',
      '...00..03303b0............', '......0333033b0...........', '......0330.03b0...........', '.....0330...03b0..........', '.....0330...03b0..........', '.....03300..03300.........', '.....000000.000000........',
    ], HEX, 4, 13).dots('12,26 13,27 12,28 13,29 14,30 13,31 14,32', 0),
  pole: () => {
    const p = P(16, 44).rect(4, 0, 8, 44, 0);
    const bands: [number, number][] = [[2, 10], [6, 6], [8, 4], [6, 6], [8, 6], [1, 6], [9, 4]];
    let y = 1;
    for (const [c, h] of bands) { p.rect(5, y, 6, h, c).rect(5, y, 6, 1, 15); y += h; }
    return p.rect(1, 10, 3, 1, 15).rect(1, 26, 3, 1, 15).rect(12, 10, 3, 1, 15).rect(12, 26, 3, 1, 15);
  },
  pair: () => {
    const p = P(44, 36);
    // an old man with a staff
    p.rect(3, 4, 2, 32, 6).oval(4, 4, 3, 3, 6).oval(4, 4, 1.4, 1.4, 0)
      .oval(13, 8, 5, 6, 7).oval(14, 9, 4, 4.4, 6).dots('13,8 16,8', 0).stamp(['.ffffff.', 'ffffffff', 'ffffffff', '.ffffff.', '..ffff..', '...ff...'], HEX, 10, 11)
      .stamp(['...888888...', '..87777778..', '.8777777778.', '877777777778', '877877778778'], HEX, 7, 15);
    for (let y = 20; y < 36; y++) p.rect(7 - (y > 29 ? 1 : 0), y, 12 + (y > 29 ? 2 : 0), 1, 7).set(7, y, 8).set(18, y, 8).set(11, y, 8).set(15, y, y % 3 ? 7 : 8);
    p.stamp(['ffffffff', '.ffffff.', '.ffffff.', '..ffff..', '...ff...'], HEX, 10, 13).rect(5, 19, 5, 2, 6);
    // a woman in red
    p.oval(32, 9, 6, 7, 8).rect(27, 9, 11, 12, 8).oval(32, 10, 3.8, 4.6, 6).dots('31,9 34,9', 0).rect(31, 13, 3, 1, 4).rect(27, 5, 11, 1, 14)
      .stamp(['...444444...', '..4cc44444..', '.4cc4444444.', '.4c444444 4.'.replace(' ', '4'), '.44cccc4444.'], HEX, 26, 16);
    for (let y = 20; y < 36; y++) { const w = 8 + Math.floor((y - 20) / 2.2); p.rect(32 - Math.floor(w / 2), y, w, 1, 4).set(32 - Math.floor(w / 2) + 2, y, 12).set(33, y, y % 2 ? 4 : 12); }
    return p.rect(28, 21, 8, 1, 14);
  },
  oldman: () => {
    const p = P(30, 40);
    p.rect(24, 6, 2, 34, 6).rect(20, 4, 8, 2, 6).rect(20, 6, 1, 3, 6).rect(18, 9, 5, 6, 0).rect(19, 10, 3, 4, 14).dots('20,11 20,12', 15)
      .oval(11, 9, 6, 7, 15).oval(12, 10, 4, 4.8, 6).dots('11,9 14,9', 0).rect(9, 7, 7, 1, 15);
    for (let y = 16; y < 40; y++) { const w = 13 + Math.floor((y - 16) / 4); p.rect(11 - Math.floor(w / 2), y, w, 1, 5).set(11 - Math.floor(w / 2) + 1, y, 13).set(11 - Math.floor(w / 2) + w - 1, y, 1).set(8, y, y % 4 ? 5 : 13).set(15, y, y % 3 ? 5 : 1); }
    return p.stamp(['.ffffffff.', 'ffffffffff', 'ffffffffff', '.ffffffff.', '.f7ffff7f.', '..ffffff..', '..f7ff7f..', '...ffff...', '....ff....'], HEX, 7, 13).rect(16, 21, 9, 2, 6).rect(7, 28, 9, 1, 14).rect(5, 37, 14, 1, 14);
  },
  shades: () => {
    const p = P(62, 34);
    for (const [x, y, c] of [[2, 6, 1], [17, 2, 3], [33, 5, 1], [47, 0, 3]] as const) {
      p.oval(x + 6, y + 5, 5, 5, c).oval(x + 6.5, y + 6, 3, 3, 0);
      for (let r = y + 9; r < 34; r++) {
        const w = 11 + (r > 24 ? 1 : 0);
        for (let i = 0; i < w; i++) if (i === 0 || i === w - 1 || r === y + 9 || (i * 2 + r) % 5 === 0) { if (r < 30 || (i + r) % 2) p.set(x + i, r, c); }
      }
    }
    return p.dots('8,12 23,8 39,11 53,6', 11);
  },
  feet: () => P(40, 24).rect(0, 14, 40, 10, 8).rect(0, 14, 40, 2, 7).rect(2, 22, 36, 2, 0)
    .stamp([
      '....0000........0000....', '...07f770......07f770...', '...077f80......077f80...', '...077780......077780...', '...077780......077780...', '..0777780.....0777780...', '.0f777780....0f777780...', '0f7f77780...0f7f77780...', '07778888000 07778888000.'.replace('000 0', '00000'), '00000000000000000000000.',
    ], HEX, 8, 4).dots('12,3 13,2 14,3 27,2 28,3 29,2', 7),
  monster: () => {
    const w = 144;
    const p = P(w, 92);
    p.oval(84, 52, 60, 46, 0).rect(84, 6, 60, 86, 0).oval(85, 52, 58, 44, 3).rect(85, 8, 59, 84, 3).oval(88, 40, 46, 27, 11).oval(92, 46, 52, 34, 3).rect(92, 12, 52, 60, 3);
    for (let line = 0; line < 14; line++) for (let x = 84 + (line % 2) * 5; x < w; x += 10) p.stamp(['0...0', '.0.0.', '..b..'], HEX, x, 14 + line * 6);
    // the open mouth, tall enough to walk into, with light a long way in
    p.oval(44, 66, 34, 26, 0).oval(48, 66, 31, 24, 4).oval(56, 68, 26, 20, 0).oval(66, 72, 17, 14, 6).oval(70, 74, 12, 10, 14).oval(72, 75, 8, 7, 15);
    p.rect(10, 88, 80, 4, 0).rect(12, 88, 78, 4, 4);
    for (let i = 0; i < 7; i++) p.stamp(['fffffff', '.fffff.', '.fffff.', '..fff..', '..fff..', '...f...', '...f...'], HEX, 20 + i * 9, 45 - Math.round(Math.sin((i + 0.6) / 2.4) * 5));
    p.oval(72, 26, 9, 9, 0).oval(72, 26, 8, 8, 14).oval(70, 26, 3, 6, 0).rect(62, 13, 20, 3, 0).dots('74,22 75,22 74,23', 15);
    return p;
  },
  rail: () => {
    const p = P(46, 32).rect(0, 2, 46, 2, 6).rect(0, 2, 46, 1, 14).rect(2, 4, 2, 28, 6).rect(42, 4, 2, 28, 6);
    ([[12, 12], [23, 14], [34, 11]] as const).forEach(([x, c]) => p.rect(x, 4, 1, 4, 7).oval(x, 13, 5, 6, 0).oval(x, 13, 4, 5, c).dots(`${x - 2},12 ${x + 1},12`, 0).rect(x - 1, 15, 3, 1, 0));
    return p;
  },
  seats: () => {
    const p = P(44, 18);
    for (const x of [0, 15, 30]) p.oval(x + 7, 7, 7, 7, 8).rect(x, 7, 14, 8, 8).oval(x + 7, 7, 5, 5, 4).rect(x + 2, 7, 10, 5, 4).rect(x + 1, 13, 12, 3, 0).rect(x + 2, 16, 2, 2, 7).rect(x + 10, 16, 2, 2, 7);
    return p;
  },
  drawer: () => P(26, 30).rect(0, 0, 26, 30, 0).rect(1, 1, 24, 28, 6).rect(1, 1, 24, 1, 14).rect(3, 4, 20, 6, 0).rect(4, 5, 18, 4, 6).rect(11, 6, 4, 2, 14).rect(3, 21, 20, 6, 0).rect(4, 22, 18, 4, 6).rect(11, 23, 4, 2, 14)
    .rect(1, 12, 24, 7, 0).rect(0, 13, 26, 6, 14).rect(1, 14, 24, 4, 6).rect(11, 15, 4, 2, 14).stamp(['..bb...', '.bbbb.b', 'bb.bbbb'], HEX, 5, 10),
  horse: () => P(30, 24).stamp([
    '....................66........', '...................6666.......', '...................660666.....', '..................66666666....', '.................e666..66.....', '................ee666.........', '.4......4444444ee6666.........', '44...6664cccc46666666.........', '4.6666666444466666666.........', '..66666666666666666660........',
    '..6666666666666666660.........', '..666666666666666660..........', '..66.6660000006666............', '..66..66.......66.66..........', '..66..66.......66..66.........', '.66...66......66...66.........', '.66...66......66...66.........',
  ], HEX, 0, 1).stamp(['8............................8', '.88........................88.', '...8888................8888...', '.......8888888888888888.......'], HEX, 0, 18).rect(3, 17, 22, 2, 8),
  ripple: () => P(16, 6),
} satisfies Record<string, () => Pixels>;
export type FigureName = keyof typeof FIGURES;
export const figure = (name: FigureName): Pixels => FIGURES[name]();
export const FIGURE_NAMES = Object.keys(FIGURES) as FigureName[];

/* ---------- walls, floors and what is behind them ---------- */
function backdrop(look: Look, x: number, y: number): Pixels {
  const p = new Pixels(T, T, look === 'stage' ? 1 : 0);
  if (look === 'stage') {
    // painted canvas, hung in strips
    if (x % 4 === 0) p.rect(0, 0, 1, T, 0);
    for (let i = 0; i < 16; i += 4) p.set((i * 5 + x * 3) % 16, (i * 3 + y * 7) % 16, 9);
  } else if (look === 'cellar') {
    if (chance(x, y) < 0.3) { const [a, b] = [Math.floor(chance(x, y, 1) * 9), Math.floor(chance(x, y, 2) * 9)]; p.oval(a + 4, b + 4, 4, 3, 8).oval(a + 4, b + 5, 3, 2, 0); }
    if (chance(x, y, 3) < 0.4) p.set(Math.floor(chance(x, y, 4) * 16), Math.floor(chance(x, y, 5) * 16), 6);
  } else if (chance(x, y, 6) < 0.36) {
    const [a, b] = [Math.floor(chance(x, y, 7) * 14) + 1, Math.floor(chance(x, y, 8) * 14) + 1];
    if (chance(x, y, 9) < 0.14) p.set(a, b, 15).dots(`${a - 1},${b} ${a + 1},${b} ${a},${b - 1} ${a},${b + 1}`, 9);
    else p.set(a, b, chance(x, y, 10) < 0.5 ? 9 : 1);
  }
  return p;
}

function ground(look: Look, x: number, y: number, { cellAt }: Level): Pixels {
  const open = (dx: number, dy: number) => { const c = cellAt(x + dx, y + dy); return c !== 'solid' && c !== 'ladder'; };
  const p = new Pixels(T, T, look === 'stage' ? 6 : look === 'cellar' ? 8 : 1);
  if (look === 'stage') {
    p.rect(0, 7, T, 1, 0).rect(0, 15, T, 1, 0).rect(x % 2 ? 5 : 12, 0, 1, 7, 0).rect(x % 2 ? 11 : 3, 8, 1, 7, 0).dots('2,3 9,4 7,11 14,12', 4);
    if (open(0, -1)) p.rect(0, 0, T, 1, 15).rect(0, 1, T, 2, 14).rect(0, 3, T, 1, 0);
  } else if (look === 'cellar') {
    for (let i = 0; i < 9; i++) p.set(Math.floor(chance(x, y, 20 + i) * 16), Math.floor(chance(x, y, 40 + i) * 16), i % 3 ? 6 : 0);
    if (chance(x, y, 11) < 0.4) p.oval(8, 9, 4, 3, 0).oval(8, 9, 3, 2, 7);
    if (open(0, -1)) { p.rect(0, 0, T, 3, 2).rect(0, 0, T, 1, 10); for (let i = 0; i < T; i += 3) p.rect(i, 3, 1, 1 + Math.floor(chance(x, i, 12) * 4), 2); }
  } else {
    for (let i = 0; i < 5; i++) { const a = Math.floor(chance(x, y, 50 + i) * 14); const b = Math.floor(chance(x, y, 60 + i) * 14); p.dots(`${a},${b} ${a + 1},${b} ${a + 1},${b + 1}`, i % 2 ? 0 : 9); }
    if (open(0, -1)) p.rect(0, 0, T, 1, 11).rect(0, 1, T, 1, 3).rect(0, 2, T, 1, 9);
  }
  if (open(0, 1)) p.rect(0, 14, T, 2, 0);
  if (open(-1, 0)) p.rect(0, 0, 1, T, 0);
  if (open(1, 0)) p.rect(15, 0, 1, T, 0);
  return p;
}

function ledge(look: Look, x: number, y: number, { cellAt }: Level): Pixels {
  const p = P(T, T);
  const end = (dx: number) => cellAt(x + dx, y) !== 'ledge';
  if (look === 'stage') {
    p.rect(0, 0, T, 6, 0).rect(0, 0, T, 1, 15).rect(0, 1, T, 3, 6).rect(7, 1, 1, 3, 0);
    if (end(-1)) p.rect(2, 6, 1, 10, 7);
    if (end(1)) p.rect(13, 6, 1, 10, 7);
  } else if (look === 'cellar') {
    p.rect(0, 0, T, 7, 0).rect(0, 0, T, 2, 10).rect(0, 2, T, 3, 6).dots('3,3 10,4 13,3', 14).rect(4, 7, 2, 3, 6).rect(11, 7, 1, 5, 6);
  } else {
    p.rect(0, 0, T, 8, 0).rect(0, 0, T, 1, 11).rect(0, 1, T, 5, 1).rect(2, 6, 12, 2, 1).dots('3,3 8,4 12,2 6,2', 9);
  }
  if (end(-1)) p.rect(0, 1, 1, 7, 0);
  if (end(1)) p.rect(15, 1, 1, 7, 0);
  return p;
}

const ladder = (look: Look) => {
  const [rail, rung] = look === 'stage' ? [14, 6] : look === 'cellar' ? [6, 14] : [9, 11];
  const p = P(T, T).rect(2, 0, 2, T, rail).rect(12, 0, 2, T, rail);
  for (const y of [2, 7, 12]) p.rect(4, y, 8, 2, rung).rect(4, y + 2, 8, 1, 0);
  return p;
};

/** Scenery that nothing touches. */
const SCENERY: Record<string, (x: number, y: number) => Pixels> = {
  c: (x) => { const p = new Pixels(T, T, 4); for (let i = 0; i < T; i += 8) p.rect(i, 0, 2, T, 0).rect(i + 4, 0, 2, T, 12); return x % 2 ? p : p.rect(6, 0, 1, T, 8); },
  m: (x) => P(T, 32).rect(7, 0, 1, 12, 7).oval(8, 20, 7, 9, 0).oval(8, 20, 6, 8, x % 3 === 0 ? 14 : x % 3 === 1 ? 7 : 13).oval(5.5, 18, 1.6, 1.4, 0).oval(10.5, 18, 1.6, 1.4, 0).stamp(x % 2 ? ['0....0', '.0000.'] : ['.0000.', '0....0'], HEX, 5, 22),
  l: () => P(T, T).oval(8, 16, 6, 6, 14).oval(8, 16, 4, 4, 15).rect(2, 15, 12, 1, 6).dots('8,6 3,9 13,9', 14),
  r: (x, y) => { const p = P(T, 40); let a = 8; for (let i = 0; i < 26 + chance(x, y) * 12; i++) { a += Math.round((chance(x, i, 13) - 0.5) * 2.4); p.rect(Math.max(0, Math.min(14, a)), i, i < 10 ? 2 : 1, 1, i % 5 ? 6 : 8); if (i === 9 || i === 17) p.rect(a - 3, i, 3, 1, 6).set(a - 4, i + 1, 6); } return p; },
  w: () => P(T, T).rect(0, 4, T, 12, 1).rect(0, 4, T, 1, 11).rect(1, 7, 6, 1, 9).rect(9, 10, 5, 1, 9).rect(3, 13, 4, 1, 3),
};
export const SCENERY_CHARS = Object.keys(SCENERY);

/** A whole level without its figures, as one picture. */
export function scene(level: Level): Pixels {
  const { rows } = level;
  const out = new Pixels(rows[0].length * T, rows.length * T, 0);
  const each = (f: (ch: string, x: number, y: number, look: Look) => void) => rows.forEach((r, y) => [...r].forEach((ch, x) => f(ch, x, y, level.layerAt(y).look)));
  each((_, x, y, look) => paste(out, backdrop(look, x, y), x * T, y * T));
  const curtain = (x: number, y: number) => rows[y]?.[x] === 'c';
  each((ch, x, y) => {
    if (ch in SCENERY && ch !== 'w') paste(out, SCENERY[ch](x, y), x * T, y * T);
    else if (ch === '-' && (curtain(x, y - 1) || curtain(x, y + 1))) paste(out, SCENERY.c(x, y), x * T, y * T);
  });
  each((ch, x, y, look) => {
    const cell = level.cellAt(x, y);
    if (ch === '#') paste(out, ground(look, x, y, level), x * T, y * T);
    else if (cell === 'ledge') paste(out, ledge(look, x, y, level), x * T, y * T);
    else if (cell === 'ladder') paste(out, ladder(look), x * T, y * T);
    else if (ch === 'w') paste(out, SCENERY.w(x, y), x * T, y * T);
  });
  return out;
}
/** Where a figure's top left corner goes when it stands on square x, y. */
export const placeOf = (p: { w: number; h: number }, x: number, y: number, aside = 0): [number, number] => [(x + aside) * T + 8 - Math.floor(p.w / 2), (y + 1) * T - p.h];
