import { Pixels } from './pixels.ts';

const P = (fill: -1 | 0 | 1 | 2 | 3 = -1) => new Pixels(16, 16, fill);
const floor = () => P(3).rect(0, 15, 16, 1, 2).rect(0, 7, 16, 1, 2).rect(4, 0, 1, 7, 2).rect(12, 8, 1, 7, 2);
const stone = () => P(3).dots('0,0 8,0 0,8 8,8 4,4 12,4 4,12 12,12', 2);
const grass = () => P(2).dots('2,3 3,2 10,5 11,4 5,11 6,10 13,12 14,11', 1).dots('7,7 1,13 12,1', 3);
const wallFace = () => P(2).rect(0, 0, 16, 2, 1).rect(0, 12, 16, 1, 1).rect(0, 13, 16, 3, 0).dots('3,5 11,8', 1);
const facade = () => P(3).rect(0, 7, 16, 1, 2).rect(0, 15, 16, 1, 2).rect(7, 0, 1, 7, 2).rect(15, 8, 1, 7, 2);

/** One third of a pointed roof standing against shingles. */
const towerRoof = (from: number) => {
  const p = P(1).rect(0, 3, 16, 1, 0).rect(0, 7, 16, 1, 0).rect(0, 11, 16, 1, 0).rect(0, 15, 16, 1, 0);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const d = Math.abs(from + x - 23.5) - (y + 1) * 1.45;
    if (d < 0) p.set(x, y, d > -2.5 || y === 15 ? 0 : (from + x + y * 3) % 7 === 0 ? 1 : 2);
  }
  return p;
};

/** Everything that fills a map square. "solid" squares cannot be walked on. */
export interface Tile { solid: boolean; draw: () => Pixels }
const open = (draw: () => Pixels): Tile => ({ solid: false, draw });
const solid = (draw: () => Pixels): Tile => ({ solid: true, draw });
/** Furniture is drawn on top of the floor it stands on. */
const on = (base: () => Pixels, paint: (p: Pixels) => Pixels): Tile => solid(() => base().over(paint(P())));

export const TILES: Record<string, Tile> = {
  // outdoors
  '.': open(grass),
  ',': open(() => grass().stamp(['.o.', 'o#o', '.o.'], { o: 3, '#': 0 }, 3, 4).stamp(['.o.', 'o#o', '.o.'], { o: 3, '#': 0 }, 10, 10)),
  '=': open(() => P(3).dots('2,2 9,4 5,9 13,11 3,14 11,14 14,6 7,1', 2).dots('6,5 12,8 1,11', 1)),
  '#': solid(() => P(1).dots('1,1 2,0 3,1 6,3 7,2 8,3 12,1 13,0 14,1 0,6 1,5 4,7 5,6 6,7 10,6 11,5 12,6 15,5 2,10 3,9 4,10 8,11 9,10 10,11 13,9 14,10 0,14 5,13 6,14 7,13 11,14 12,13 13,14', 2)
    .dots('2,2 3,2 7,4 8,4 13,2 14,2 1,7 5,8 6,8 11,7 12,7 3,11 4,11 9,12 10,12 14,11 15,11 0,15 6,15 7,15 12,15 13,15 0,3 10,2 15,8 8,8 1,12 9,0', 0)),
  T: solid(() => grass().rect(6, 11, 4, 5, 0).rect(7, 11, 1, 4, 1)
    .stamp(['....oooooo......', '..ooxxxxxxoo....', '.oxxxyyxxxxxo...', '.oxxyyxxxxxxxo..', 'oxxxxxxxxyyxxo..', 'oxxxxxxxyyxxxxo.', 'oxxyyxxxxxxxxxo.', '.oxxxxxxxxxxxxo.', '.oxxxxxxyxxxxo..', '..oxxxxxxxxxo...', '...ooooooooo....'], { o: 0, x: 1, y: 2 }, 1, 0)),
  '~': solid(() => P(1).rect(2, 3, 5, 1, 2).rect(9, 8, 6, 1, 2).rect(0, 12, 4, 1, 2).rect(11, 2, 3, 1, 3)),
  R: solid(() => P(1).rect(0, 3, 16, 1, 0).rect(0, 7, 16, 1, 0).rect(0, 11, 16, 1, 0).rect(0, 15, 16, 1, 0)
    .dots('4,0 4,1 4,2 12,0 12,1 12,2 0,4 0,5 0,6 8,4 8,5 8,6 4,8 4,9 4,10 12,8 12,9 12,10 0,12 0,13 0,14 8,12 8,13 8,14', 0)),
  B: solid(facade),
  w: solid(() => facade().rect(4, 2, 8, 11, 0).rect(5, 3, 6, 9, 1).rect(7, 3, 2, 9, 0).rect(5, 7, 6, 1, 0).rect(3, 13, 10, 1, 1).dots('5,3 6,3 5,4 9,3', 3)),
  G: solid(() => P(3).dots('2,2 9,4 5,9 13,11 3,14', 2).rect(1, 2, 2, 14, 0).rect(13, 2, 2, 14, 0).rect(0, 1, 4, 2, 0).rect(12, 1, 4, 2, 0)),
  V: solid(() => P(1).rect(0, 14, 16, 2, 0).stamp(['..o...o...o...o.', '.oxo.oxo.oxo.oxo', '..o...o...o...o.', '..#...#...#...#.', '..#...#...#...#.'], { o: 3, x: 2, '#': 0 }, 0, 2)
    .stamp(['..o...o...o...o.', '.oxo.oxo.oxo.oxo', '..#...#...#...#.', '..#...#...#...#.'], { o: 2, x: 3, '#': 0 }, 0, 9)),
  n: solid(() => grass().rect(1, 5, 14, 3, 0).rect(2, 5, 12, 1, 2).rect(1, 9, 14, 2, 0).rect(2, 9, 12, 1, 2).rect(2, 11, 2, 4, 0).rect(12, 11, 2, 4, 0)),
  I: open(() => P(3).dots('2,2 9,4 5,9 11,11 3,14', 2).rect(0, 2, 2, 14, 0).rect(14, 2, 2, 14, 0).rect(0, 1, 3, 2, 0).rect(13, 1, 3, 2, 0)),
  // a stair tower, three squares wide: roof, then wall with its own edges
  '<': solid(() => towerRoof(0)),
  '^': solid(() => towerRoof(16)),
  '>': solid(() => towerRoof(32)),
  '|': solid(() => facade().rect(0, 0, 2, 16, 0)),
  ';': solid(() => facade().rect(14, 0, 2, 16, 0)),
  '`': solid(() => P(1).rect(3, 0, 1, 16, 0).rect(7, 0, 1, 16, 0).rect(11, 0, 1, 16, 0).rect(15, 0, 1, 16, 0).dots('1,3 5,9 9,5 13,12 2,13 9,14 13,2', 2)),
  Z: open(() => P(2).dots('1,1 6,2 11,1 14,4 3,5 8,6 12,8 1,9 6,10 10,12 14,13 3,13', 3).dots('2,2 7,3 12,2 15,5 4,6 9,7 13,9 2,10 7,11 11,13 15,14 4,14', 1)),
  J: open(() => P(3).rect(0, 0, 2, 16, 0).rect(14, 0, 2, 16, 0).rect(2, 3, 12, 1, 1).rect(2, 7, 12, 1, 1).rect(2, 11, 12, 1, 1).rect(2, 15, 12, 1, 1).dots('4,1 11,5 5,9 10,13', 2)),
  C: solid(() => P(1).rect(0, 12, 4, 1, 2).rect(11, 14, 4, 1, 2)
    .stamp(['.......oo.......', '......oxxo......', '.....oxxxxo.....', '....oxyyyyxo....', '....oxyyyyxo....', '....oxooooxo....', '....oxyyyyxo....', '....oxyyyyxo....', '....oxooooxo....', '....oxyyyyxo....', '....oxyyyyxo....', '.....oooooo.....'], { o: 0, x: 3, y: 2 }, 0, 1)),
  '?': solid(() => P(1).rect(2, 13, 5, 1, 2).rect(10, 6, 4, 1, 2)
    .stamp(['..x......x......', '..x..x...x..x...', '..o..x.x.o..x...', '..o..o.x.o..o.x.', '..o..o.o.o..o.x.', '..o..o.o.o..o.o.', '..o..o.o.o..o.o.', '..o..o.o.o..o.o.', '..o..o.o.o..o.o.'], { o: 0, x: 3 }, 0, 4)),
  P: solid(() => grass().rect(7, 3, 2, 12, 0).stamp(['oooooooooooo..', 'oxxxxxxxxxxxo.', 'oxoxoxxoxoxxxo', 'oxxxxxxxxxxxo.', 'oooooooooooo..'], { o: 0, x: 3 }, 1, 3).dots('5,15 10,15 6,14', 1)),
  Y: solid(() => grass().rect(1, 5, 14, 5, 0).rect(2, 6, 12, 3, 3).rect(3, 10, 2, 5, 0).rect(11, 10, 2, 5, 0).rect(5, 3, 6, 5, 0).rect(6, 4, 4, 3, 3).rect(6, 4, 3, 1, 1).rect(6, 6, 4, 1, 1)),
  '!': solid(() => P(2).dots('1,1 6,2 11,1 14,4 3,13 10,14', 3).dots('2,2 7,3 12,2 15,5 4,14 11,15', 1)
    .stamp(['.oo..........oo.', 'oxxo........oxxo', 'oxxxoooooooooxxo', '.oxxxxxxxxxxxxo.', 'oxxxoooooooooxxo', 'oxxo........oxxo', '.oo..........oo.'], { o: 0, x: 3 }, 0, 5)),
  '+': solid(() => P(3).rect(0, 0, 2, 16, 0).rect(14, 0, 2, 16, 0).rect(2, 3, 12, 1, 1).rect(2, 15, 12, 1, 1).rect(3, 5, 9, 8, 0).rect(4, 6, 7, 5, 1).rect(4, 11, 7, 1, 3).rect(9, 5, 1, 9, 2)),

  // indoors
  ' ': solid(() => P(0)),
  W: solid(() => P(0).rect(0, 0, 16, 1, 1)),
  M: solid(wallFace),
  v: solid(() => wallFace().rect(3, 2, 10, 9, 0).rect(4, 3, 8, 7, 3).rect(7, 3, 2, 7, 0).rect(4, 6, 8, 1, 0)),
  _: open(floor),
  ':': open(stone),
  r: open(() => P(1).box(0, 0, 16, 16, 1).dots('3,3 7,3 11,3 5,5 9,5 13,5 3,7 7,7 11,7 5,9 9,9 13,9 3,11 7,11 11,11 5,13 9,13 13,13', 2)),
  b: on(floor, (p) => p.rect(2, 0, 12, 16, 0).rect(3, 1, 10, 14, 3).rect(4, 2, 8, 4, 2).rect(4, 2, 8, 3, 3).box(4, 1, 8, 5, 1).rect(3, 7, 10, 8, 2).rect(3, 7, 10, 1, 1).rect(3, 10, 10, 1, 1)),
  t: on(floor, (p) => p.rect(0, 3, 16, 8, 0).rect(1, 4, 14, 5, 2).rect(1, 4, 14, 1, 3).rect(1, 11, 2, 4, 0).rect(13, 11, 2, 4, 0)),
  c: on(floor, (p) => p.rect(4, 2, 8, 2, 0).rect(4, 4, 1, 4, 0).rect(11, 4, 1, 4, 0).rect(5, 5, 6, 1, 1).rect(3, 8, 10, 3, 0).rect(4, 8, 8, 1, 2).rect(4, 11, 1, 4, 0).rect(11, 11, 1, 4, 0)),
  s: on(floor, (p) => p.rect(0, 0, 16, 15, 0).rect(1, 1, 14, 5, 1).rect(1, 8, 14, 5, 1)
    .stamp(['x.xy.xx.y.x.xx', 'x.xy.xx.y.xyxx', 'xyxy.xxyy.xyxx', 'xyxy.xxyy.xyxx'], { x: 3, y: 2 }, 1, 2).stamp(['.xx.y.xy.xx.x.', '.xxyy.xy.xxyx.', 'yxxyy.xyxxxyx.', 'yxxyy.xyxxxyxy'], { x: 3, y: 2 }, 1, 9)),
  f: on(floor, (p) => p.rect(2, 0, 12, 15, 0).rect(3, 1, 10, 3, 2).rect(3, 5, 10, 3, 2).rect(3, 9, 10, 4, 2).rect(6, 2, 4, 1, 0).rect(6, 6, 4, 1, 0).rect(6, 10, 4, 1, 0)),
  p: on(floor, (p) => p.rect(5, 10, 6, 5, 0).rect(6, 11, 4, 3, 2).stamp(['.....x.....', '..x..xx..x.', '.xxx.x..xx.', '..xxxx.xxx.', 'x..xxxxxx.x', 'xxx.xxxx.xx', '.xxxxxxxxx.', '...xxxxx...', '....xx.....'], { x: 1 }, 2, 1)),
  o: on(floor, (p) => p.rect(3, 0, 10, 15, 0).rect(4, 1, 8, 13, 1).rect(5, 5, 6, 5, 0).dots('6,7 7,6 8,7 9,8 7,8', 3).rect(4, 3, 8, 1, 2).rect(4, 11, 8, 1, 2)),

  // things that hold something to read, drawn on the floor or the wall
  L: on(floor, (p) => p.rect(0, 3, 16, 8, 0).rect(1, 4, 14, 5, 2).rect(1, 11, 2, 4, 0).rect(13, 11, 2, 4, 0).rect(3, 1, 10, 6, 0).rect(4, 2, 4, 4, 3).rect(8, 2, 4, 4, 3).rect(5, 3, 2, 1, 1).rect(9, 3, 2, 1, 1).rect(5, 5, 2, 1, 1)),
  S: on(floor, (p) => p.rect(0, 3, 16, 8, 0).rect(1, 4, 14, 5, 2).rect(1, 11, 2, 4, 0).rect(13, 11, 2, 4, 0).rect(2, 2, 6, 6, 3).rect(3, 3, 4, 1, 1).rect(3, 5, 4, 1, 1)
    .stamp(['..##..', '.#xx#.', '#x#xx#', '#x##x#', '.#xx#.', '..##..'], { '#': 0, x: 3 }, 9, 1)),
  N: on(floor, (p) => p.rect(0, 3, 16, 8, 0).rect(1, 4, 14, 5, 2).rect(1, 11, 2, 4, 0).rect(13, 11, 2, 4, 0).rect(4, 1, 3, 5, 0).rect(6, 0, 7, 3, 0).rect(11, 3, 2, 3, 0).rect(3, 6, 11, 2, 0).rect(5, 2, 1, 3, 3).rect(2, 6, 1, 3, 3)),
  H: on(floor, (p) => p.rect(2, 0, 12, 15, 0).rect(3, 1, 10, 13, 1).rect(7, 1, 1, 13, 0).rect(5, 7, 1, 2, 3).rect(9, 7, 1, 2, 3).rect(4, 2, 2, 3, 2).rect(9, 2, 3, 3, 2)),
  K: solid(() => wallFace().rect(0, 1, 16, 10, 0).rect(1, 2, 14, 8, 1).stamp(['.x.x..xx.x....', '....xx....xx..', '..x...xx......', 'xx..x....x.x..'], { x: 3 }, 1, 3)),
  Q: solid(() => wallFace().rect(3, 1, 10, 10, 0).rect(4, 2, 8, 8, 3).stamp(['..xx..', '.xooxz', '.xooxz', '..xxz.', '...z..', '..z...'], { x: 0, o: 2, z: 1 }, 5, 3)),
  E: solid(() => wallFace().rect(3, 1, 10, 15, 0).rect(4, 2, 8, 14, 1).rect(5, 4, 6, 3, 3).rect(6, 5, 4, 1, 0).dots('10,10', 3)),
  F: solid(() => wallFace().rect(1, 0, 14, 16, 0).rect(2, 1, 12, 9, 2).rect(2, 4, 12, 1, 1).rect(2, 7, 12, 1, 1).rect(5, 1, 1, 9, 1).rect(10, 1, 1, 9, 1).rect(4, 10, 8, 5, 0).stamp(['..x.x.', '.xxxx.', 'xxyyxx', 'xyyyyx'], { x: 2, y: 3 }, 5, 11)),
  '[': on(floor, (p) => p.rect(6, 9, 4, 6, 0).rect(4, 14, 8, 2, 0).rect(1, 1, 14, 9, 0).rect(2, 2, 12, 6, 1).rect(2, 8, 12, 1, 3).rect(3, 3, 10, 4, 2).box(3, 3, 10, 4, 1).rect(12, 3, 2, 1, 3).rect(12, 6, 2, 1, 3)),
  ']': on(floor, (p) => p.rect(2, 1, 12, 14, 0).rect(3, 2, 10, 5, 1).rect(4, 7, 8, 5, 2).rect(3, 7, 1, 7, 1).rect(12, 7, 1, 7, 1).rect(4, 12, 8, 2, 1).dots('6,4 9,4', 0)),
  '{': on(floor, (p) => p.rect(0, 3, 16, 8, 0).rect(1, 4, 14, 5, 2).rect(1, 11, 2, 4, 0).rect(13, 11, 2, 4, 0).stamp(['.........oo', '.......ooxo', '.....ooxxo.', '...ooxxoo..', '.oooxoo....', 'oyyooo.....', 'oyo........', '.o.........'], { o: 0, x: 3, y: 1 }, 2, 0)),
  '}': on(floor, (p) => p.rect(0, 3, 16, 8, 0).rect(1, 4, 14, 5, 2).rect(1, 11, 2, 4, 0).rect(13, 11, 2, 4, 0).rect(4, 0, 8, 9, 0).rect(5, 1, 6, 7, 3).rect(6, 2, 4, 1, 0).rect(6, 4, 4, 1, 1).rect(6, 6, 3, 1, 1)),
  '&': on(floor, (p) => p.rect(0, 3, 16, 8, 0).rect(1, 4, 14, 5, 2).rect(1, 11, 2, 4, 0).rect(13, 11, 2, 4, 0).rect(2, 4, 6, 4, 3).rect(3, 5, 4, 1, 1).stamp(['.x.x.', 'xxxxx', '.xxx.', '..o..', '.ooo.', '.ooo.', '.ooo.'], { o: 0, x: 3 }, 9, 0)),
  '*': on(floor, (p) => p.rect(1, 1, 14, 14, 0).rect(2, 9, 12, 5, 1).stamp(['x.xy.xx.y.x.', 'x.xy.xx.y.xy', 'xyxy.xxyy.xy'], { x: 3, y: 2 }, 2, 10).rect(2, 2, 12, 6, 2).rect(3, 3, 5, 4, 3).rect(8, 3, 5, 4, 3).rect(8, 3, 1, 4, 0).rect(4, 4, 3, 1, 1).rect(10, 4, 2, 1, 1).rect(10, 6, 2, 1, 1)),
  '$': on(floor, (p) => p.rect(2, 8, 12, 3, 0).rect(3, 9, 10, 1, 2).rect(3, 11, 2, 4, 0).rect(11, 11, 2, 4, 0).stamp(['..oooooo..', '.oxxxxxxo.', 'oxxxxxxxxo', 'oooooooooo', '....oo....', '....oo....', '..oooooo..'], { o: 0, x: 3 }, 3, 1)),
  '%': solid(() => wallFace().rect(1, 1, 14, 10, 0).rect(2, 2, 12, 8, 3).stamp(['.x..x..x..x.', 'xxxxxxxxxxxx', 'xxxxxxxxxxxx', '.y..y..y..y.', 'yyyyyyyyyyyy'], { x: 1, y: 0 }, 2, 4)),
  '/': solid(() => wallFace().stamp(['xx........xx', 'xxx......xxx', '.xxx....xxx.', '..xo....ox..', '...o....o...', '....o..o....', '.....oo.....', '....o..o....', '...o....o...'], { o: 0, x: 3 }, 2, 2)),
  '@': open(() => floor().rect(1, 1, 14, 14, 0).rect(3, 3, 10, 2, 1).rect(4, 7, 8, 2, 1).rect(5, 11, 6, 1, 1).rect(1, 1, 14, 1, 2)),
  U: open(() => P(1).rect(0, 0, 16, 2, 3).rect(1, 4, 14, 2, 3).rect(2, 8, 12, 2, 2).rect(3, 12, 10, 2, 2).rect(0, 2, 16, 2, 0).rect(0, 6, 16, 2, 0).rect(0, 10, 16, 2, 0).rect(0, 14, 16, 2, 0)),
  X: open(() => P(0).rect(1, 1, 14, 2, 2).rect(2, 5, 12, 2, 2).rect(3, 9, 10, 2, 1).rect(4, 13, 8, 2, 1)),
  D: open(() => P(0).rect(2, 1, 12, 15, 1).rect(7, 1, 2, 15, 0).dots('6,9 9,9', 3)),
  O: open(() => stone().rect(1, 9, 14, 6, 1).rect(2, 10, 12, 4, 2)),
};
