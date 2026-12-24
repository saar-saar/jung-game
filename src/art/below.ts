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

/** A straight line, "w" pixels wide and one high at every step. */
const line = (p: Pixels, x0: number, y0: number, x1: number, y1: number, c: number, w = 1) => {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) p.rect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), w, 1, c);
  return p;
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

/**
 * Kneeling, sitting back on the heels, leaning forward, and as far down as it goes. However long you wait, one line of pixels
 * stays between your forehead and the floor. This screen has nothing smaller.
 */
export type Kneeling = 'heels' | 'lean' | 'low';
export function kneeling(how: Kneeling): Pixels {
  const legs = (p: Pixels, y: number) => p.rect(0, y, 15, 5, 0).rect(1, y + 1, 13, 3, 7).rect(0, y + 2, 3, 3, 0).rect(1, y + 2, 2, 2, 4);
  if (how === 'heels') return P(24, 21).rect(1, 17, 15, 4, 0).rect(2, 18, 13, 2, 7).rect(1, 18, 3, 2, 4).rect(7, 14, 14, 5, 0).rect(8, 15, 12, 3, 7).stamp(HEAD, HEX, 4, 0).stamp(COAT.still.slice(0, 7), HEX, 4, 9);
  if (how === 'lean') {
    const p = legs(P(30, 20), 15).oval(8, 12, 7, 6, 0).oval(8, 12, 6, 5, 9).oval(15, 9, 9, 6, 0).oval(15, 9, 8, 5, 9);
    return p.rect(18, 11, 4, 9, 0).rect(19, 11, 2, 7, 9).rect(19, 18, 3, 1, 6).oval(23.5, 7.5, 5, 5.5, 0).oval(23.5, 7.5, 4, 4.5, 6).oval(22, 5, 4, 3, 8);
  }
  const p = legs(P(32, 17), 12).oval(8, 9, 7.5, 7, 0).oval(8, 9, 6.5, 6, 9).oval(15, 9, 10, 6, 0).oval(15, 9, 9, 5, 9).rect(12, 9, 11, 4, 9);
  p.oval(26, 10.5, 5.5, 5, 0).oval(26, 10.5, 4.5, 4, 6).oval(25, 8.4, 4.4, 2.6, 8).rect(14, 13, 10, 3, 0).rect(15, 13, 9, 2, 9).rect(23, 14, 3, 2, 6);
  // the line of light
  return p.rect(21, 15, 11, 1, -1).rect(23, 14, 6, 2, 6).rect(20, 16, 12, 1, 15);
}

/* ---------- figures, standing on their bottom edge ---------- */
/** A seat on the gallery, with a sheet of paper over it. */
const cushion = (dark: number, light: number) => P(28, 30).oval(14, 24, 13, 6, 0).oval(14, 23, 12, 5, dark).oval(14, 21, 10, 3, light).rect(6, 0, 16, 12, 0).rect(7, 1, 14, 10, 15).rect(9, 3, 10, 1, 8).rect(9, 5, 8, 1, 8).rect(9, 7, 9, 1, 8);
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

  /* ---- in the dreamt house ---- */
  bed: () => P(42, 26).rect(0, 2, 3, 24, 0).rect(1, 3, 1, 22, 7).rect(39, 10, 3, 16, 0).rect(40, 11, 1, 14, 7).rect(2, 14, 38, 8, 0).rect(3, 15, 36, 6, 15)
    .oval(9, 14, 6, 4, 0).oval(9, 14, 5, 3, 15).rect(16, 12, 23, 9, 0).rect(17, 13, 22, 8, 1).rect(17, 13, 22, 2, 9).stamp(['fffffff', '.ffffff', '..fffff', '...ffff', '....fff', '.....ff', '......f'], HEX, 13, 13).dots('24,18 29,17 34,19 27,20 32,20', 9),
  desk: () => {
    const p = P(40, 32).rect(2, 12, 36, 7, 0).rect(3, 13, 34, 5, 6).rect(3, 13, 34, 1, 14).rect(16, 14, 8, 3, 14).rect(17, 15, 6, 1, 6);
    // legs that can't stand straight
    for (const [x, d] of [[5, 1], [33, -1]] as const) { line(p, x, 19, x - d * 2, 25, 0, 3); line(p, x - d * 2, 25, x + d, 31, 0, 3); line(p, x + 1, 19, x - d * 2 + 1, 25, 14); line(p, x - d * 2 + 1, 25, x + d + 1, 31, 14); }
    p.rect(7, 9, 12, 3, 0).rect(8, 9, 10, 2, 15).rect(10, 7, 10, 3, 0).rect(11, 8, 8, 2, 15).dots('12,8 14,8 16,8', 7);
    return line(p.rect(26, 8, 5, 4, 0).rect(27, 9, 3, 2, 1), 29, 8, 34, 0, 15).dots('33,1 33,0 34,1', 7);
  },
  deckchairs: () => {
    const chair = (stripe: number) => {
      const p = P(26, 32).rect(2, 0, 3, 32, 0).rect(3, 1, 1, 30, 6).rect(21, 0, 3, 32, 0).rect(22, 1, 1, 30, 6).rect(2, 0, 22, 3, 0).rect(3, 1, 20, 1, 6);
      for (let y = 3; y < 24; y++) for (let x = 5; x < 21; x++) p.set(x, y, y === 15 || y === 16 ? (((x - 5) >> 2) % 2 ? 7 : 0) : ((x - 5) >> 2) % 2 ? 15 : stripe);
      return p.rect(0, 23, 26, 3, 0).rect(1, 24, 24, 1, 6).rect(0, 26, 3, 6, 0).rect(23, 26, 3, 6, 0).rect(1, 26, 1, 5, 6).rect(24, 26, 1, 5, 6);
    };
    return paste(paste(P(64, 32), chair(4), 0, 0), chair(1), 38, 0);
  },
  clock: () => {
    const p = P(20, 58).rect(2, 4, 16, 54, 0).rect(3, 5, 14, 52, 6).rect(3, 5, 1, 52, 14).stamp(['......0000......', '....00eeee00....', '..00e6666 6e00..'.replace(' ', '6')], HEX, 2, 1)
      .oval(10, 14, 6, 6, 0).oval(10, 14, 5, 5, 15).rect(6, 26, 8, 20, 0).rect(7, 27, 6, 18, 1).rect(9, 27, 1, 11, 14).oval(9.5, 39, 2.6, 2.6, 14).rect(1, 54, 18, 4, 0).rect(2, 55, 16, 2, 6);
    return line(line(p, 10, 14, 10, 11, 0), 10, 14, 13, 16, 0);
  },
  dollhouse: () => {
    // standing on its roof
    const p = P(36, 38).rect(5, 1, 26, 21, 0).rect(6, 2, 24, 19, 15).rect(4, 0, 28, 3, 0).rect(5, 1, 26, 1, 2).rect(6, 11, 24, 1, 7);
    for (const [x, y] of [[9, 5], [23, 5], [9, 14], [16, 14], [23, 14]]) p.box(x, y, 5, 5, 0).rect(x + 1, y + 1, 3, 3, 14).rect(x + 2, y + 1, 1, 3, 6);
    p.rect(16, 3, 5, 8, 0).rect(17, 3, 3, 7, 4).set(18, 8, 14);
    for (let y = 0; y < 14; y++) p.rect(2 + y, 22 + y, 32 - y * 2, 1, 0).rect(4 + y, 22 + y, Math.max(0, 28 - y * 2), 1, y % 3 === 2 ? 0 : 4);
    return p.rect(6, 34, 9, 4, 0).rect(7, 35, 7, 3, 6).rect(21, 34, 9, 4, 0).rect(22, 35, 7, 3, 6);
  },
  trunk: () => P(32, 20).rect(0, 4, 32, 16, 0).rect(1, 5, 30, 14, 6).oval(16, 6, 15, 5, 0).oval(16, 6.5, 14, 4, 6).rect(1, 9, 30, 1, 0).rect(5, 3, 2, 16, 14).rect(25, 3, 2, 16, 14).rect(14, 8, 4, 4, 0).rect(15, 9, 2, 2, 14).rect(10, 13, 12, 4, 0).rect(11, 14, 10, 2, 4),
  window: () => P(30, 36).oval(15, 14, 14, 14, 0).oval(15, 14, 13, 13, 6).oval(15, 14, 11, 11, 0).oval(15, 14, 10, 10, 1).rect(6, 17, 18, 1, 11).rect(7, 18, 16, 3, 9).rect(9, 21, 12, 2, 9).stamp(['...88....88.....', '..888888888888..', '8888888888888888'], HEX, 7, 14)
    .oval(19, 9, 2.6, 2.6, 15).oval(20, 8, 2, 2, 1).dots('9,9 13,7 11,12 15,11', 15).rect(14, 3, 2, 22, 6).rect(4, 13, 22, 1, 6),
  frame: () => P(30, 72).rect(0, 0, 30, 36, 0).rect(1, 1, 28, 34, 14).rect(3, 3, 24, 30, 6).rect(4, 4, 22, 28, 0).rect(5, 5, 20, 26, 11).dots('8,8 14,8 20,8 11,13 17,13 23,13 8,18 14,18 20,18 11,23 17,23 23,23 8,28 14,28 20,28', 15).dots('2,2 27,2 2,33 27,33', 15),
  paintings: () => {
    // The dream as it was told in 1925, the comparison of 1927, and the dream in the memoir: see the entry "versions".
    const p = P(76, 42);
    type Floor = [top: number, height: number, colour: number];
    const house = (x: number, sky: number, roof: number, floors: Floor[]) => {
      p.rect(x, 0, 24, 42, 0).rect(x + 1, 1, 22, 40, 14).rect(x + 3, 3, 18, 36, 0).rect(x + 4, 4, 16, 17, sky).rect(x + 4, 21, 16, 17, 6);
      p.stamp(['.....00.....', '...004400...', '.0044444400.', '044444444440'], HEX, x + 6, roof);
      for (const [top, height, colour] of floors) p.rect(x + 6, top, 12, height, 0).rect(x + 7, top + 1, 10, height - 1, colour);
      return x;
    };
    // no upstairs, a door on the street, a hole in every floor, and a look into the tomb
    let x = house(0, 1, 10, [[14, 7, 7], [21, 5, 8], [26, 5, 8], [31, 6, 0]]);
    p.rect(x + 11, 16, 3, 5, 4).rect(x + 11, 26, 2, 1, 14).rect(x + 13, 31, 2, 1, 14).dots(`${x + 8},35 ${x + 10},34 ${x + 11},35 ${x + 14},35 ${x + 15},34`, 15);
    // a storey on top, and a cave full of rubble
    x = house(26, 15, 4, [[8, 6, 11], [14, 7, 7], [21, 7, 4], [28, 10, 8]]);
    p.dots(`${x + 9},10 ${x + 14},10 ${x + 9},17 ${x + 14},17`, 0).dots(`${x + 8},33 ${x + 10},35 ${x + 12},32 ${x + 13},36 ${x + 15},34`, 7);
    // the storey is a salon with the lights on, and there are two skulls
    x = house(52, 1, 4, [[8, 6, 14], [14, 7, 4], [21, 7, 7], [28, 10, 0]]);
    p.rect(x + 9, 10, 2, 2, 5).rect(x + 13, 10, 2, 2, 5).rect(x + 15, 21, 2, 1, 14).rect(x + 8, 28, 2, 1, 14);
    for (const s of [x + 9, x + 13]) p.rect(s, 34, 3, 2, 15).set(s + 1, 36, 15).dots(`${s},35 ${s + 2},35`, 0);
    return p;
  },
  table: () => {
    const p = P(78, 30).rect(4, 14, 3, 16, 0).rect(71, 14, 3, 16, 0).rect(5, 14, 1, 16, 6).rect(72, 14, 1, 16, 6).rect(0, 10, 78, 5, 0).rect(1, 11, 76, 3, 15);
    for (let x = 1; x < 77; x++) p.rect(x, 14, 1, 4 + ((x >> 2) % 3), x % 4 ? 15 : 7);
    for (const x of [6, 22, 48, 64]) p.oval(x + 3, 10, 4, 1.5, 0).oval(x + 3, 9.6, 3, 1, 7).rect(x + 9, 5, 3, 3, 14).rect(x + 10, 8, 1, 3, 14);
    return p.oval(39, 7, 7, 4, 0).oval(39, 7, 6, 3, 6).dots('36,6 39,5 42,6', 14).rect(38, 0, 1, 2, 7).rect(41, 1, 1, 2, 7);
  },
  scales: () => {
    const p = P(44, 40).rect(20, 6, 4, 32, 0).rect(21, 7, 2, 30, 14).rect(12, 36, 20, 4, 0).rect(13, 37, 18, 2, 14).oval(22, 5, 3, 3, 0).oval(22, 5, 2, 2, 14);
    line(line(p, 5, 12, 39, 4, 0, 2), 5, 11, 39, 3, 14, 2);
    // the sun weighs more than the moon tonight
    for (const [x, y] of [[6, 12], [38, 4]]) { line(line(p, x, y, x - 5, y + 12, 7), x, y, x + 5, y + 12, 7); p.rect(x - 7, y + 12, 15, 3, 0).rect(x - 6, y + 12, 13, 2, 14); }
    return p.oval(6, 19, 4, 4, 0).oval(6, 19, 3.2, 3.2, 14).set(5, 18, 15).oval(38, 11, 4, 4, 0).oval(38, 11, 3.2, 3.2, 15).oval(40, 10, 2.6, 2.6, 0);
  },
  plans: () => {
    const p = P(40, 40);
    line(line(p, 6, 28, 2, 39, 0, 3), 33, 28, 36, 39, 0, 3);
    p.rect(3, 0, 34, 32, 0).rect(4, 1, 32, 30, 6).rect(6, 3, 28, 26, 15);
    // a building in section, floor by floor
    for (let f = 0; f < 4; f++) p.box(12, 9 + f * 5, 16, 6, 1);
    line(line(p, 11, 9, 19, 4, 1), 28, 9, 20, 4, 1);
    return p.rect(16, 9, 1, 20, 1).rect(23, 14, 1, 10, 1).rect(8, 24, 24, 1, 1).dots('9,6 10,6 9,8 30,6 31,6 31,8 30,12 9,14 9,19', 7).dots('6,3 33,3 6,28 33,28', 4);
  },
  section: () => {
    const p = P(34, 42).stamp(['.....00.....', '...004400...', '.0044444400.', '0ffffffffff0', '0f1ff11ff1f0', '0f1ff11ff1f0', '0ffffffffff0', '0fff1441fff0'], HEX, 11, 0);
    const bands: [number, number][] = [[2, 3], [6, 6], [4, 6], [7, 7], [8, 6], [0, 5]];
    p.rect(3, 8, 28, 34, 0);
    let y = 9;
    for (const [c, h] of bands) { p.rect(4, y, 26, h, c); for (let x = 5; x < 29; x += 5) p.set(x + (y % 3), y + 1 + (x % Math.max(1, h - 2)), c === 0 ? 7 : 0); y += h; }
    return p.rect(8, 37, 4, 1, 15).rect(18, 38, 3, 1, 15).rect(1, 39, 32, 3, 0).rect(2, 40, 30, 1, 14);
  },
  brick: () => P(24, 20).rect(2, 8, 20, 12, 0).rect(3, 9, 18, 10, 7).rect(3, 9, 18, 1, 15).rect(3, 14, 18, 1, 8).rect(12, 9, 1, 5, 8).rect(0, 1, 20, 8, 0).rect(1, 2, 18, 6, 4).rect(1, 2, 18, 1, 12).oval(13, 5, 2.4, 1.6, 0).set(12, 6, 12).set(13, 6, 12),
  ring: () => P(18, 9).rect(6, 7, 6, 2, 0).oval(9, 4.5, 6, 4, 0).oval(9, 4.5, 5, 3, 7).oval(9, 4.5, 3.4, 1.8, 0).rect(7, 7, 4, 2, 7).dots('6,2 7,1 8,1', 15),
  slab: () => {
    const p = P(56, 24);
    for (let i = 0; i < 22; i++) p.rect(38 + Math.floor(i / 3), 23 - i, 6, 1, 0).rect(39 + Math.floor(i / 3), 23 - i, 4, 1, i % 7 ? 7 : 8);
    return p.oval(43, 9, 3, 3.5, 0).oval(43, 9, 2, 2.5, 14).oval(43.5, 9, 1, 1.4, 0);
  },
  pot: () => P(28, 18).oval(12, 10, 9, 8, 0).oval(12, 10, 8, 7, 6).rect(7, 1, 10, 4, 0).rect(8, 2, 8, 2, 6).rect(5, 9, 15, 2, 12).stamp(['0....', '00...', '000..', '0000.', '00000', '0000.', '000..'], HEX, 15, 3).dots('9,6 10,7 9,8 10,9 9,11 10,12 9,13', 14).oval(24, 16, 3, 2, 0).oval(24, 16, 2, 1, 6).rect(20, 16, 2, 2, 6),
  skulls: () => {
    const skull = P(15, 13).oval(7, 6, 7, 6, 0).oval(7, 6, 6, 5, 7).oval(6, 5, 5, 3.6, 15).oval(4.5, 7, 1.8, 1.8, 0).oval(9.5, 7, 1.8, 1.8, 0).rect(7, 9, 1, 2, 0).rect(3, 10, 9, 3, 0).rect(4, 10, 7, 2, 7).dots('5,11 7,11 9,11', 0);
    const p = paste(paste(P(46, 16), skull, 5, 2), skull.mirrored(), 24, 3);
    // one has a hole in it, and both are half under the dust
    line(line(p, 28, 4, 31, 8, 0), 31, 8, 30, 10, 0);
    for (let x = 0; x < 46; x++) p.rect(x, 14 - Math.round(chance(x >> 1, 3) * 1.6), 1, 3, x % 5 ? 7 : 8);
    return p.rect(0, 13, 7, 1, 15).rect(39, 12, 6, 1, 15);
  },
  crack: () => {
    const p = P(24, 48);
    let x = 12;
    for (let y = 0; y < 48; y++) {
      if (y % 5 === 0) x += chance(y, 4) < 0.5 ? -1 : 1;
      const w = 1 + Math.floor(y / 13);
      for (let i = -w - 4; i <= w + 4; i++) if ((i + y) % 2 === 0 && chance(i, y) < 0.7) p.set(x + i, y, 14);
      p.rect(x - w, y, w * 2 + 1, 1, 14).rect(x - Math.floor(w / 2), y, w, 1, 15);
    }
    return p;
  },
  /* ---- a stair too many ---- */
  bible: () => {
    const p = P(46, 40).rect(6, 30, 34, 3, 0).rect(7, 30, 32, 2, 6).rect(20, 32, 6, 8, 0).rect(21, 32, 4, 7, 6).rect(12, 38, 22, 2, 6).rect(1, 6, 44, 24, 0).rect(2, 7, 42, 22, 3);
    // scales, row over row
    for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) {
      const [x, y] = [4 + i * 5 + (r % 2) * 2.5, 9 + r * 4];
      p.oval(x, y, 2.6, 2.4, 0).oval(x, y - 0.6, 2.2, 2, (i + r) % 3 ? 11 : 15);
    }
    return p.rect(0, 6, 1, 24, 0).rect(45, 6, 1, 24, 0).rect(22, 6, 3, 24, 1).rect(22, 6, 1, 24, 9).rect(1, 26, 44, 4, 15).rect(1, 28, 44, 1, 7).rect(0, 5, 46, 1, 0);
  },
  mirror: () => P(24, 40).oval(12, 16, 12, 16, 0).oval(12, 16, 10.6, 14.6, 14).oval(12, 16, 8.6, 12.6, 8).oval(12, 16, 7.6, 11.6, 7).rect(10, 32, 4, 8, 6).rect(5, 38, 14, 2, 6)
    // somebody, but not very clearly
    .oval(12, 13, 3, 4, 8).rect(8, 18, 8, 9, 8).rect(9, 17, 6, 1, 8),
  // the column with its four bridges, drawn on a board
  plate: () => P(44, 34).rect(0, 0, 44, 30, 0).rect(1, 1, 42, 28, 14).rect(3, 3, 38, 24, 15).rect(20, 13, 4, 12, 4).rect(18, 11, 8, 2, 4).rect(15, 9, 14, 2, 4).rect(5, 8, 34, 1, 4).rect(5, 4, 1, 21, 4).rect(38, 4, 1, 21, 4).rect(5, 25, 34, 1, 4)
    .dots('9,6 13,6 31,6 35,6 8,14 8,18 35,14 35,18 21,6 22,6', 7).rect(8, 30, 3, 4, 6).rect(33, 30, 3, 4, 6),
  shoes: () => {
    const p = P(60, 10);
    for (const [x, c] of [[1, 4], [15, 1], [30, 8], [45, 6]]) p.oval(x + 4, 7, 4.5, 3, 0).oval(x + 4, 7, 3.6, 2.2, c).oval(x + 9, 6, 4.5, 3, 0).oval(x + 9, 6, 3.6, 2.2, c).rect(x + 3, 6, 3, 1, 0).rect(x + 8, 5, 3, 1, 0);
    return p;
  },
  // Jung's father, with his forehead on the floor. From here you see his back.
  bowed: () => P(40, 18).oval(9, 10, 8, 7.5, 0).oval(9, 10, 7, 6.5, 8).oval(19, 9, 13, 7, 0).oval(19, 9, 12, 6, 8).oval(18, 6, 9, 2, 7).rect(15, 9, 15, 5, 8)
    .rect(1, 13, 15, 5, 0).rect(2, 14, 13, 3, 8).rect(1, 16, 3, 2, 0).oval(33, 12.5, 5.5, 5.5, 0).oval(33, 12.5, 4.5, 4.5, 6).oval(32, 10, 4.6, 2.8, 15).rect(28, 9, 1, 4, 15).rect(18, 15, 12, 3, 0).rect(19, 15, 11, 2, 8).rect(29, 15, 3, 2, 6).rect(30, 16, 6, 2, 6),
  cushionA: () => cushion(2, 10),
  cushionB: () => cushion(1, 9),
  cushionC: () => cushion(5, 13),
  cushionD: () => cushion(6, 14),
  littledoor: () => {
    const p = P(30, 40).oval(15, 14, 15, 14, 14).rect(0, 14, 30, 26, 14).oval(15, 15, 12, 12, 0).rect(3, 15, 24, 25, 0).oval(15, 15, 11, 11, 6).rect(4, 15, 22, 23, 6).rect(4, 38, 22, 2, 15);
    for (const x of [9, 15, 20]) p.rect(x, 6, 1, 32, 0);
    return p.rect(22, 22, 2, 4, 15).rect(3, 15, 1, 25, 15).rect(26, 15, 1, 25, 15);
  },
  envelope: () => P(20, 10).rect(0, 0, 20, 10, 0).rect(1, 1, 18, 8, 15).rect(1, 1, 18, 1, 7).oval(10, 5, 2.6, 2.6, 4),
  fish: () => P(30, 14).oval(12, 7, 11, 5.5, 0).oval(12, 7, 10, 4.5, 3).oval(11, 5.5, 8, 2, 11).rect(21, 5, 3, 4, 0).rect(23, 3, 3, 8, 0).rect(25, 1, 4, 12, 0).rect(22, 6, 3, 2, 3).rect(24, 4, 2, 6, 3).rect(26, 2, 2, 10, 3).rect(4, 5, 2, 2, 15).rect(4, 5, 1, 1, 0).rect(8, 4, 1, 6, 1),
} satisfies Record<string, () => Pixels>;
export type FigureName = keyof typeof FIGURES;
export const figure = (name: FigureName): Pixels => FIGURES[name]();
export const FIGURE_NAMES = Object.keys(FIGURES) as FigureName[];

/* ---------- walls, floors and what is behind them ---------- */
/** "row" counts from the top of the layer. */
function backdrop(look: Look, x: number, y: number, row: number): Pixels {
  const p = new Pixels(T, T, look === 'stage' ? 1 : 0);
  if (look === 'stage') {
    // painted canvas, hung in strips
    if (x % 4 === 0) p.rect(0, 0, 1, T, 0);
    for (let i = 0; i < 16; i += 4) p.set((i * 5 + x * 3) % 16, (i * 3 + y * 7) % 16, 9);
  } else if (look === 'cellar') {
    if (chance(x, y) < 0.3) { const [a, b] = [Math.floor(chance(x, y, 1) * 9), Math.floor(chance(x, y, 2) * 9)]; p.oval(a + 4, b + 4, 4, 3, 8).oval(a + 4, b + 5, 3, 2, 0); }
    if (chance(x, y, 3) < 0.4) p.set(Math.floor(chance(x, y, 4) * 16), Math.floor(chance(x, y, 5) * 16), 6);
  } else if (look === 'attic') {
    // the underside of the roof: laths, and a post here and there
    p.rect(0, 5, T, 1, 8).rect(0, 13, T, 1, 8);
    if (x % 7 === 3) p.rect(5, 0, 5, T, 6).rect(5, 0, 1, T, 14).rect(9, 0, 1, T, 0);
  } else if (look === 'salon') {
    p.rect(0, 0, T, T, 3);
    if (row === 0) p.rect(0, 0, T, 7, 15).rect(0, 3, T, 1, 7).rect(0, 6, T, 1, 14).rect(x % 2 ? 3 : 11, 7, 3, 2, 14);
    else if (row < 6) p.stamp(['...b...', '..bfb..', '...b...', '..2b...', '...22..'], HEX, x % 2 ? 1 : 8, row % 2 ? 2 : 9);
    else if (row === 6) p.rect(0, 6, T, 10, 15).rect(0, 6, T, 2, 14).rect(0, 8, T, 1, 6).rect(x % 2 ? 0 : 3, 12, x % 2 ? 13 : 13, 1, 7).rect(x % 2 ? 12 : 3, 12, 1, 4, 7);
    else p.rect(0, 0, T, T, 15).rect(x % 2 ? 12 : 3, 0, 1, 10, 7).rect(x % 2 ? 0 : 3, 10, 13, 1, 7).rect(0, 13, T, 3, 7).rect(0, 13, T, 1, 14);
  } else if (look === 'hall') {
    p.rect(0, 7, T, 1, 8).rect(0, 15, T, 1, 8).rect(x % 2 ? 4 : 10, 0, 1, 7, 8).rect(x % 2 ? 12 : 2, 8, 1, 7, 8);
    if (chance(x, y) < 0.25) p.rect(x % 2 ? 6 : 12, 2, 3, 3, 8);
    if (row === 0) p.rect(0, 0, T, 4, 6).rect(0, 4, T, 1, 0);
  } else if (look === 'divan') {
    // red sandstone with pierced screens between the ribs, under a row of niches
    if (row < 3) {
      p.rect(0, 0, T, T, 4).rect(0, 15, T, 1, 0);
      for (let i = 4; i < T; i += 8) p.oval(i, 8, 3, 5, 6).oval(i, 9, 2, 4, 0);
    } else if (x % 6 === 5) p.rect(6, 0, 4, T, 4).rect(6, 0, 1, T, 6);
    else if (row < 15 && (x % 6 === 2 || x % 6 === 3)) for (let j = 0; j < T; j += 2) p.stamp([j % 4 ? '6.4.6.4.6.4.6.4.' : '.6.4.6.4.6.4.6.4'], HEX, 0, j);
    else if (row % 2) p.rect(0, 15, T, 1, 8);
  } else if (look === 'vault') {
    // three round arches, eight squares wide each
    for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
      const [dx, dy] = [((x * T + i) % 128) - 64, row * T + j - 66];
      const out = dy < 0 ? Math.hypot(dx, dy) : Math.abs(dx);
      if (out > 52 && out < 61) p.set(i, j, Math.floor((dy < 0 ? Math.atan2(dy, dx) * 14 : dy / 7) + 40) % 2 ? 4 : 8);
      else if (out >= 61) p.set(i, j, (row * T + j) % 8 === 7 || (x * T + i + ((row * T + j) >> 3) * 5) % 11 === 0 ? 0 : 8);
    }
  } else if (look === 'cave') {
    if (chance(x, y) < 0.5) { const [a, b] = [Math.floor(chance(x, y, 1) * 9), Math.floor(chance(x, y, 2) * 12)]; line(p, a, b, a + 5, b + 2, 8); p.set(a + 6, b + 3, 8); }
  } else if (chance(x, y, 6) < 0.36) {
    const [a, b] = [Math.floor(chance(x, y, 7) * 14) + 1, Math.floor(chance(x, y, 8) * 14) + 1];
    if (chance(x, y, 9) < 0.14) p.set(a, b, 15).dots(`${a - 1},${b} ${a + 1},${b} ${a},${b - 1} ${a},${b + 1}`, 9);
    else p.set(a, b, chance(x, y, 10) < 0.5 ? 9 : 1);
  }
  return p;
}

function ground(look: Look, x: number, y: number, level: Level): Pixels {
  const { cellAt } = level;
  const open = (dx: number, dy: number) => { const c = cellAt(x + dx, y + dy); return c !== 'solid' && c !== 'ladder'; };
  const p = new Pixels(T, T, ({ stage: 6, cellar: 8, deep: 1, attic: 6, salon: 6, hall: 8, vault: 7, cave: 8, divan: 4 } as const)[look]);
  const floor = open(0, -1);
  if (look === 'attic') {
    const inside = [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => open(i, j)));
    if (floor) p.rect(0, 5, T, 1, 0).rect(0, 11, T, 1, 0).rect(x % 2 ? 4 : 11, 0, 1, 5, 0).rect(x % 2 ? 13 : 7, 6, 1, 5, 0).rect(0, 0, T, 1, 14);
    else if (y >= 8) p.rect(0, 7, T, 1, 0).rect(0, 15, T, 1, 0);
    else if (inside) { // roof tiles
      p.rect(0, 0, T, T, 4);
      for (let j = 0; j < T; j += 4) p.rect(0, j + 3, T, 1, 0).rect((j + x * 3) % 8, j, 1, 3, 0).rect(((j + x * 3) % 8) + 8, j, 1, 3, 0);
      p.dots('3,1 10,5 6,9 13,13', 12);
    } else { // the night over it
      p.rect(0, 0, T, T, 0);
      if (chance(x, y, 21) < 0.4) p.set(Math.floor(chance(x, y, 22) * 16), Math.floor(chance(x, y, 23) * 16), chance(x, y, 24) < 0.3 ? 15 : 8);
    }
  } else if (look === 'salon') {
    // parquet; the walls at the sides are panelled
    if (x === 0 || x === level.rows[0].length - 1) p.rect(0, 0, T, T, 15).rect(3, 0, 1, T, 14).rect(12, 0, 1, T, 14);
    else {
      for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) if ((i + Math.abs(j - 9)) % 8 === 0) p.set(i, j, 0);
      p.rect(0, 14, T, 2, 0);
      if (floor) p.rect(0, 0, T, 2, 14).rect(0, 2, T, 1, 0);
    }
  } else if (look === 'hall') {
    if (floor) { p.rect(0, 0, T, T, 4).rect(0, 0, T, 1, 12); for (const [j, a] of [[4, 3], [9, 11], [14, 6]] as const) p.rect(0, j, T, 1, 0).rect(a, j - 4, 1, 4, 0).rect((a + 8) % 16, j - 4, 1, 4, 0); }
    else p.rect(0, 0, T, 1, 7).rect(0, 7, T, 1, 0).rect(0, 8, T, 1, 7).rect(0, 15, T, 1, 0).rect(x % 2 ? 5 : 12, 0, 1, 7, 0).rect(x % 2 ? 13 : 3, 8, 1, 7, 0).dots('2,4 9,3 6,12 14,11', 0);
  } else if (look === 'vault') {
    // layers of brick between the stone
    if (y % 3 === 0 && !floor) { p.rect(0, 0, T, T, 4); for (let j = 3; j < T; j += 4) p.rect(0, j, T, 1, 8).rect((j * 3 + x * 5) % 8, j - 3, 1, 3, 8).rect(((j * 3 + x * 5) % 8) + 8, j - 3, 1, 3, 8); }
    else { p.rect(0, 7, T, 1, 8).rect(0, 15, T, 1, 8).rect(x % 2 ? 6 : 13, 0, 1, 7, 8).rect(x % 2 ? 12 : 4, 8, 1, 7, 8).dots('2,2 9,4 6,10 14,12', 8); if (floor) p.rect(0, 0, T, 1, 15).rect(0, 7, T, 1, 0); }
  } else if (look === 'cave') {
    for (let i = 0; i < 6; i++) { const [a, b] = [Math.floor(chance(x, y, 70 + i) * 13), Math.floor(chance(x, y, 80 + i) * 13)]; line(p, a, b, a + 3, b + 1 + (i % 2), i % 3 ? 0 : 7); }
    if (floor) for (let i = 0; i < T; i++) p.rect(i, 0, 1, 2 + Math.floor(chance(x * 16 + i, y) * 2.4), i % 4 ? 7 : 15); // dust
  } else if (look === 'divan') {
    p.rect(0, 7, T, 1, 0).rect(0, 15, T, 1, 0).rect(x % 2 ? 5 : 12, 0, 1, 7, 0).rect(x % 2 ? 11 : 3, 8, 1, 7, 0).dots('2,3 9,4 7,11 14,12', 6);
    if (floor && cellAt(x, y - 1) === 'air') p.rect(0, 0, T, 3, 12).rect(0, 0, T, 1, 14).rect(0, 3, T, 1, 0);
  } else if (look === 'stage') {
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

function ledge(look: Look, x: number, y: number, { cellAt, rows }: Level): Pixels {
  const p = P(T, T);
  const end = (dx: number) => cellAt(x + dx, y) !== 'ledge';
  if (look === 'stage') {
    p.rect(0, 0, T, 6, 0).rect(0, 0, T, 1, 15).rect(0, 1, T, 3, 6).rect(7, 1, 1, 3, 0);
    if (end(-1)) p.rect(2, 6, 1, 10, 7);
    if (end(1)) p.rect(13, 6, 1, 10, 7);
  } else if (look === 'cellar') {
    p.rect(0, 0, T, 7, 0).rect(0, 0, T, 2, 10).rect(0, 2, T, 3, 6).dots('3,3 10,4 13,3', 14).rect(4, 7, 2, 3, 6).rect(11, 7, 1, 5, 6);
  } else if (look === 'attic' || look === 'hall') {
    p.rect(0, 0, T, 7, 0).rect(0, 0, T, 5, 6).rect(0, 0, T, 1, 14).rect(x % 2 ? 4 : 10, 2, 5, 1, 0);
    if (end(-1)) line(p, 3, 6, 9, 14, 6, 2);
    if (end(1)) line(p, 11, 6, 5, 14, 6, 2);
  } else if (rows[y][x] === '=') {
    // the stair that isn't there in the real hall has no colour either
    return p.rect(0, 0, T, 6, 0).rect(0, 0, T, 5, 7).rect(0, 0, T, 2, 15);
  } else if (look === 'divan') {
    return p.rect(0, 0, T, 9, 0).rect(0, 0, T, 2, 14).rect(0, 2, T, 5, 4).rect(0, 4, T, 1, 12).rect(x % 2 ? 3 : 9, 7, 4, 3, 4);
  } else if (look === 'vault' || look === 'cave') {
    p.rect(0, 0, T, 9, 0).rect(0, 0, T, 7, look === 'vault' ? 7 : 8).rect(0, 0, T, 1, look === 'vault' ? 15 : 7).rect(x % 2 ? 5 : 11, 1, 1, 6, 0).dots('2,3 8,4 14,5', 0);
  } else {
    p.rect(0, 0, T, 8, 0).rect(0, 0, T, 1, 11).rect(0, 1, T, 5, 1).rect(2, 6, 12, 2, 1).dots('3,3 8,4 12,2 6,2', 9);
  }
  if (end(-1)) p.rect(0, 1, 1, 7, 0);
  if (end(1)) p.rect(15, 1, 1, 7, 0);
  return p;
}

const ladder = (look: Look) => {
  const [rail, rung] = ({ stage: [14, 6], cellar: [6, 14], deep: [9, 11], attic: [6, 14], salon: [14, 15], hall: [6, 14], vault: [8, 7], cave: [8, 7], divan: [6, 14] } as const)[look];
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
  // in the dreamt house: windows, portraits, torches, shields, the heavy door
  n: (x) => {
    const p = P(30, 66).oval(14, 14, 14, 14, 15).rect(0, 14, 29, 50, 15).oval(14, 14, 12, 12, 1).rect(2, 14, 25, 46, 1);
    for (let i = 0; i < 9; i++) p.set(4 + Math.floor(chance(x, i, 31) * 20), 6 + Math.floor(chance(x, i, 32) * 34), 15);
    return p.rect(2, 44, 25, 16, 0).rect(2, 44, 25, 1, 8).rect(13, 2, 3, 58, 15).rect(2, 22, 25, 2, 15).rect(2, 40, 25, 2, 15).rect(0, 60, 29, 4, 14).rect(0, 63, 29, 1, 6);
  },
  p: (x) => {
    const p = P(24, 32).rect(0, 0, 24, 32, 0).rect(1, 1, 22, 30, 14).rect(3, 3, 18, 26, 6).rect(4, 4, 16, 24, x % 2 ? 4 : 2).dots('1,1 22,1 1,30 22,30', 15);
    return p.oval(12, 22, 7, 7, x % 3 ? 1 : 0).rect(4, 28, 16, 1, 6).rect(5, 29, 14, 1, 6).oval(12, 12, 4, 5, 6).oval(12, 9, 5, 4, x % 2 ? 15 : 7).oval(11.4, 12, 2, 2.6, 12).dots('11,12 13,12', 0).rect(11, 15, 3, 1, 4).rect(10, 18, 4, 2, 15);
  },
  f: () => P(T, 30).rect(6, 14, 4, 12, 0).rect(7, 14, 2, 11, 6).rect(4, 13, 8, 3, 0).rect(5, 13, 6, 2, 8).stamp(['....c...', '...cc...', '...ccc..', '..ceecc.', '..ceeec.', '.ceefeec', '.ceffeec', '.ceffeec', '..ceeec.', '...ccc..'], HEX, 4, 3),
  s: (x) => {
    const p = P(T, 22);
    for (let y = 0; y < 20; y++) { const w = y < 11 ? 14 : 14 - Math.round((y - 11) * 1.5); if (w > 0) p.rect(8 - (w >> 1), y, w, 1, 0); if (y > 0 && w > 2) p.rect(9 - (w >> 1), y, w - 2, 1, (y < 9) === (x % 2 === 0) ? 4 : 14); }
    return p.rect(7, 1, 2, 15, 15);
  },
  D: () => {
    const p = P(36, 48).oval(18, 17, 18, 17, 7).rect(0, 17, 36, 31, 7).oval(18, 17, 15, 14, 0).rect(3, 17, 30, 31, 0).oval(18, 17, 14, 13, 6).rect(4, 17, 28, 31, 6);
    for (let x = 9; x < 32; x += 6) p.rect(x, 5, 1, 43, 0);
    return p.rect(4, 18, 24, 3, 8).rect(4, 38, 24, 3, 8).dots('7,19 13,19 19,19 25,19 7,39 13,39 19,39 25,39', 7).oval(27, 30, 2.4, 2.4, 14).oval(27, 30, 1, 1, 0);
  },
  // The column in the council hall: slim below, and at the top a capital of brackets, wider than your arms can reach.
  // Its square is the foot.
  K: () => {
    const p = P(112, 144).rect(44, 116, 24, 28, 0).rect(45, 117, 22, 27, 4).rect(42, 136, 28, 8, 6).rect(47, 50, 18, 68, 0).rect(48, 50, 16, 68, 6);
    for (let y = 54; y < 116; y += 8) p.rect(48, y, 16, 1, 0).dots(`52,${y + 4} 56,${y + 3} 60,${y + 4}`, 14);
    for (let i = 0; i < 7; i++) {
      const [w, y] = [24 + i * 13, 48 - i * 8];
      p.rect(56 - (w >> 1), y, w, 8, 0).rect(57 - (w >> 1), y, w - 2, 7, i % 2 ? 6 : 4);
      for (let x = 60 - (w >> 1); x < 54 + (w >> 1); x += 8) p.oval(x + 2, y + 4, 2, 2, 14);
    }
    return p;
  },
  w: () => P(T, T).rect(0, 4, T, 12, 1).rect(0, 4, T, 1, 11).rect(1, 7, 6, 1, 9).rect(9, 10, 5, 1, 9).rect(3, 13, 4, 1, 3),
};
export const SCENERY_CHARS = Object.keys(SCENERY);

/** A whole level without its figures, as one picture. */
export function scene(level: Level): Pixels {
  const { rows } = level;
  const out = new Pixels(rows[0].length * T, rows.length * T, 0);
  const each = (f: (ch: string, x: number, y: number, look: Look) => void) => rows.forEach((r, y) => [...r].forEach((ch, x) => f(ch, x, y, level.layerAt(y).look)));
  each((_, x, y, look) => paste(out, backdrop(look, x, y, y - level.layerAt(y).from), x * T, y * T));
  const curtain = (x: number, y: number) => rows[y]?.[x] === 'c';
  each((ch, x, y) => {
    if (ch === 'K') paste(out, SCENERY.K(x, y), x * T - 48, (y + 1) * T - 144);
    else if (ch in SCENERY && ch !== 'w') paste(out, SCENERY[ch](x, y), x * T, y * T);
    else if (ch === '-' && (curtain(x, y - 1) || curtain(x, y + 1))) paste(out, SCENERY.c(x, y), x * T, y * T);
  });
  each((ch, x, y, look) => {
    const cell = level.cellAt(x, y);
    if (ch === '#' || (ch === 'S' && cell === 'solid')) paste(out, ground(look, x, y, level), x * T, y * T);
    if (ch === 'S' && cell === 'solid') out.box(x * T, y * T, T, T, 0).rect(x * T + 1, y * T + 1, T - 2, 2, 15);
    if (cell === 'ledge') paste(out, ledge(look, x, y, level), x * T, y * T);
    else if (cell === 'ladder') paste(out, ladder(look), x * T, y * T);
    else if (ch === 'w') paste(out, SCENERY.w(x, y), x * T, y * T);
  });
  return out;
}
/** Where a figure's top left corner goes when it stands on square x, y. */
export const placeOf = (p: { w: number; h: number }, x: number, y: number, aside = 0): [number, number] => [(x + aside) * T + 8 - Math.floor(p.w / 2), (y + 1) * T - p.h];
