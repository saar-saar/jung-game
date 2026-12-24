/**
 * The lake with everything there is to visit, for the top of the map panel. Every place has its own four shades, the same as when
 * you walk there, and the dreams hang from the spot where they begin. A sketch: the order along the shore is right, distances aren't.
 * There are two drawings, one lying down and one standing up for phones.
 */
import { PLACES } from '../world/places.ts';
import { EGA } from './ega.ts';
import { YOU } from './plans.ts';
import { Pixels } from './pixels.ts';

type Point = readonly [x: number, y: number];
interface Drawing {
  w: number;
  h: number;
  /** The water: circles along a line, joined up. */
  water: (readonly [x: number, y: number, r: number])[];
  path: Point[];
  /** Bottom middle of each building. */
  at: Record<'burgholzli' | 'kusnacht' | 'boathouse' | 'bollingen', Point>;
  /** Middle of each dream. */
  dreams: Record<string, Point>;
  /** The dots that lead there. */
  dots: Record<string, Point[]>;
  /** Top middle of each name. */
  signs: Record<string, Point>;
  /** Where you stand, by map: your feet. */
  you: Record<string, Point>;
  trees: Point[];
  boat: Point;
}
export const LYING: Drawing = {
  w: 268, h: 122,
  water: [[34, 86, 9], [62, 86, 19], [108, 84, 24], [158, 82, 22], [188, 78, 9], [201, 76, 2.6], [209, 76, 2.6], [222, 80, 10], [248, 81, 9]],
  path: [[34, 56], [40, 62], [66, 59], [96, 53], [130, 53], [166, 54], [190, 62], [205, 66], [220, 63], [230, 60]],
  at: { burgholzli: [34, 55], kusnacht: [128, 51], boathouse: [157, 62], bollingen: [232, 60] },
  dreams: { dream: [84, 19], below: [157, 85], above: [247, 87] },
  dots: { dream: [[59, 30], [64, 26]], below: [[157, 66], [157, 70]], above: [[235, 64], [238, 71]] },
  signs: { burgholzli: [34, 9], dream: [84, 32], kusnacht: [128, 5], shore: [182, 34], bollingen: [203, 9], below: [157, 98], above: [238, 100] },
  you: { burgholzli: [46, 63], shore: [92, 56], kusnacht: [140, 57], upper: [192, 65], bollingen: [214, 65], dream: [103, 30], below: [138, 96], above: [222, 97] },
  trees: [[8, 30], [62, 48], [108, 40], [150, 30], [170, 26], [258, 40], [8, 70], [14, 108], [44, 112], [196, 104], [206, 110], [240, 106], [258, 98], [260, 70]],
  boat: [226, 79],
};
export const STANDING: Drawing = {
  w: 122, h: 202,
  water: [[18, 78, 8], [26, 96, 19], [38, 124, 25], [54, 152, 18], [68, 172, 8], [76, 181, 2.6], [82, 184, 2.6], [94, 189, 8], [112, 190, 7]],
  path: [[28, 48], [36, 60], [50, 76], [62, 96], [74, 114], [80, 130], [80, 150], [82, 170], [92, 178]],
  at: { burgholzli: [28, 48], kusnacht: [96, 112], boathouse: [66, 118], bollingen: [100, 180] },
  dreams: { dream: [88, 34], below: [36, 118], above: [24, 170] },
  dots: { dream: [[55, 36], [61, 34]], below: [[55, 117], [59, 117]], above: [[76, 191], [66, 188], [56, 184]] },
  signs: { burgholzli: [28, 5], dream: [87, 47], kusnacht: [96, 65], shore: [94, 121], bollingen: [99, 138], below: [38, 134], above: [30, 184] },
  you: { burgholzli: [44, 56], shore: [54, 86], kusnacht: [82, 116], upper: [80, 156], bollingen: [82, 178], dream: [108, 44], below: [16, 128], above: [47, 180] },
  trees: [[8, 58], [58, 62], [114, 70], [70, 80], [114, 104], [8, 160], [20, 172], [34, 184], [14, 192], [56, 192], [66, 60]],
  boat: [100, 189],
};

const SHADES = PLACES.flatMap((p) => [...p.palette]);
/** First the four shades of every place, then the sixteen colours of the dreams. */
export const LAKE_COLOURS: readonly string[] = [...SHADES, ...EGA];
const nr = (id: string) => PLACES.findIndex((p) => p.id === id) * 4;
const DREAM = SHADES.length;

const HOSPITAL = new Pixels(46, 25)
  .rect(0, 4, 46, 9, 0).rect(1, 5, 44, 7, 1).rect(1, 8, 44, 1, 0).rect(0, 12, 46, 13, 0).rect(1, 13, 44, 11, 3)
  .stamp(['......oo......', '....ooxxoo....', '..ooxxxxxxoo..', 'ooxxxxxxxxxxoo'], { o: 0, x: 3 }, 16, 1).rect(16, 5, 14, 20, 0).rect(17, 5, 12, 19, 3).rect(21, 17, 4, 8, 0).rect(22, 18, 2, 7, 1);
for (const x of [3, 7, 11, 32, 36, 40]) HOSPITAL.rect(x, 14, 2, 3, 0).rect(x, 19, 2, 3, 0);
HOSPITAL.rect(19, 8, 2, 3, 0).rect(25, 8, 2, 3, 0).rect(19, 13, 2, 3, 0).rect(25, 13, 2, 3, 0);
const HOUSE = new Pixels(30, 32)
  .rect(0, 9, 30, 8, 0).rect(1, 10, 28, 6, 1).rect(1, 13, 28, 1, 0).rect(0, 16, 30, 16, 0).rect(1, 17, 28, 14, 3)
  .stamp(['....oo....', '....oo....', '...oxxo...', '...oxxo...', '..oxxxxo..', '..oxxxxo..', '.oxxxxxxo.', '.oxxxxxxo.', 'oxxxxxxxxo', 'oooooooooo'], { o: 0, x: 1 }, 10, 0)
  .rect(11, 10, 8, 22, 0).rect(12, 10, 6, 21, 3).rect(14, 12, 2, 3, 0).rect(14, 18, 2, 3, 0).rect(13, 25, 4, 7, 0);
for (const x of [3, 7, 21, 25]) HOUSE.rect(x, 19, 2, 3, 0).rect(x, 25, 2, 3, 0);
const BOATHOUSE = new Pixels(15, 12)
  .stamp(['.......o.......', '.....ooooo.....', '...ooyyyyyoo...', '.ooyyyyyyyyyoo.', 'ooooooooooooooo'], { o: 0, y: 1 }).rect(1, 5, 13, 7, 0).rect(2, 5, 11, 7, 3).rect(5, 7, 5, 5, 0);
const TOWER = new Pixels(38, 30).stamp([
  '.......oo.............................', '......oyyo.....................o......', '.....oyyyyo...................oyo.....', '....oyyyyyyo.................oyyyo....', '...oyyyyyyyyo...............oyyyyyo...',
  '..oyyyyyyyyyyo.............oyyyyyyyo..', '.oyyyyyyyyyyyyo...........oyyyyyyyyyo.', 'oooooooooooooooo..........ooooooooooo.',
], { o: 0, y: 1 }).rect(1, 8, 15, 22, 0).rect(2, 8, 13, 21, 3).rect(26, 8, 10, 22, 0).rect(27, 8, 8, 21, 3).rect(15, 16, 12, 5, 0).rect(16, 17, 10, 3, 1).rect(15, 21, 12, 9, 0).rect(16, 21, 10, 8, 3)
  .rect(5, 11, 2, 3, 0).rect(10, 11, 2, 3, 0).rect(5, 17, 2, 3, 0).rect(10, 17, 2, 3, 0).rect(7, 23, 4, 7, 0).rect(30, 11, 2, 3, 0).rect(30, 17, 2, 3, 0).rect(19, 23, 4, 7, 0);
HOSPITAL.dots('2,23 9,18 34,23 42,18', 2);
TOWER.dots('3,15 8,21 13,26 3,27 28,15 33,21 28,26', 2);

/** What there is to see of each dream, in its own colours, 25 by 17. */
const SCENES: Record<string, () => Pixels> = {
  // the house, cut open: salon, hall, vault, cave
  dream: () => new Pixels(25, 17, 0).stamp(['....44444....', '..444444444..', '4444444444444'], { 4: 4 }, 6, 0).rect(7, 3, 11, 4, 14).rect(7, 7, 11, 3, 4).rect(7, 10, 11, 3, 7).rect(7, 13, 11, 4, 8)
    .rect(9, 4, 2, 2, 5).rect(14, 4, 2, 2, 5).rect(12, 8, 1, 2, 14).rect(9, 11, 2, 2, 8).rect(14, 11, 2, 2, 8).rect(10, 15, 2, 1, 15).rect(14, 15, 2, 1, 15),
  // curtains, a stage and a mask, and dark water below
  below: () => new Pixels(25, 17, 1).rect(0, 0, 25, 2, 4).rect(0, 0, 4, 11, 4).rect(21, 0, 4, 11, 4).rect(1, 0, 1, 11, 12).rect(23, 0, 1, 11, 12).rect(3, 10, 19, 1, 6)
    .stamp(['.wwwww.', 'wwwwwww', 'w..w..w', 'wwwwwww', '.w...w.', '..www..'], { w: 15 }, 9, 3).rect(0, 11, 25, 6, 0).dots('4,13 5,13 11,14 12,14 18,13 19,13 8,16 15,16', 3),
  // the column, the gallery, and the stair up to the little door
  above: () => new Pixels(25, 17, 0).rect(0, 0, 3, 17, 4).rect(22, 0, 3, 17, 4).rect(3, 9, 19, 1, 14).rect(3, 10, 19, 1, 4).rect(8, 11, 9, 1, 6).rect(10, 12, 5, 1, 4).rect(11, 13, 3, 4, 6)
    .rect(12, 8, 2, 1, 15).rect(14, 7, 2, 1, 15).rect(16, 6, 2, 1, 15).rect(18, 5, 4, 1, 15).rect(19, 2, 2, 3, 14),
};
const UNKNOWN = ['.ooooo.', 'oo...oo', '.....oo', '...ooo.', '...oo..', '.......', '...oo..'];

export function lakeMap(d: Drawing, here: string | undefined, known: readonly string[]): Pixels {
  const p = new Pixels(d.w, d.h);
  const random = (x: number, y: number) => { const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return n - Math.floor(n); };
  const depth = (x: number, y: number) => {
    let best = -99;
    d.water.slice(1).forEach(([bx, by, br], i) => {
      const [ax, ay, ar] = d.water[i];
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
      best = Math.max(best, ar + (br - ar) * t - Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t));
    });
    return best;
  };
  // Land has the shades of the nearest place; the borders fray.
  const near: [number, Point][] = [[nr('burgholzli'), d.at.burgholzli], [nr('kusnacht'), d.at.kusnacht], [nr('bollingen'), d.at.bollingen]];
  const shadesAt = (x: number, y: number) => near.map(([n, [px, py]]) => [Math.hypot(x - px, y - py) + random(y, x) * 24, n]).sort((a, b) => a[0] - b[0])[0][1];
  const WATER = nr('shore');
  for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) {
    const deep = depth(x, y);
    const r = random(x, y);
    if (deep > 0) p.set(x, y, WATER + (deep < 1.3 ? 0 : (y % 5 === 2 && (x + y * 7) % 17 < 5 && deep > 4) ? 2 : 1));
    else p.set(x, y, shadesAt(x, y) + (deep > -1.6 ? 3 : r < 0.03 ? 1 : r > 0.98 ? 3 : 2));
  }
  // the path
  d.path.slice(1).forEach(([bx, by], i) => {
    const [ax, ay] = d.path[i];
    const n = Math.ceil(Math.hypot(bx - ax, by - ay));
    for (let k = 0; k <= n; k++) p.rect(Math.round(ax + ((bx - ax) * k) / n) - 1, Math.round(ay + ((by - ay) * k) / n) - 1, 3, 3, WATER + 3);
  });
  const put = (what: Pixels, x: number, y: number, first: number) => what.data.forEach((c, i) => { if (c >= 0) p.set(x + (i % what.w), y + Math.floor(i / what.w), first + c); });
  for (const [x, y] of d.trees) {
    const s = shadesAt(x, y);
    p.oval(x, y, 4, 4, s).oval(x, y, 3, 3, s + 1).set(x - 1, y - 1, s + 2).set(x, y - 2, s + 2).rect(x - 1, y + 4, 2, 2, s);
  }
  const stand = (what: Pixels, [x, y]: Point, id: string) => put(what, x - Math.floor(what.w / 2), y - what.h, nr(id));
  stand(HOSPITAL, d.at.burgholzli, 'burgholzli');
  stand(HOUSE, d.at.kusnacht, 'kusnacht');
  stand(BOATHOUSE, d.at.boathouse, 'kusnacht');
  stand(TOWER, d.at.bollingen, 'bollingen');
  p.stamp(['..o..', '..xo.', '.oooo', 'xxxxx', '.ooo.'], { o: WATER, x: WATER + 3 }, d.boat[0] - 2, d.boat[1] - 2);

  for (const [id, [x, y]] of Object.entries(d.dreams)) {
    for (const [dx, dy] of d.dots[id]) p.oval(dx, dy, 2, 2, DREAM).rect(dx - 1, dy - 1, 2, 2, DREAM + 15);
    // a balloon, as in a comic strip
    p.oval(x + 0.5, y + 0.5, 17, 12, DREAM).oval(x + 0.5, y + 0.5, 16, 11, DREAM + 15).oval(x + 0.5, y + 0.5, 15, 10, DREAM);
    if (!known.includes(id)) { p.stamp(UNKNOWN, { o: DREAM + 15 }, x - 3, y - 3); continue; }
    SCENES[id]().data.forEach((c, i) => {
      const [sx, sy] = [i % 25, Math.floor(i / 25)];
      if (((sx - 12) / 14.4) ** 2 + ((sy - 8) / 9.6) ** 2 <= 1) p.set(x - 12 + sx, y - 8 + sy, DREAM + c);
    });
  }
  const you = here && d.you[here];
  if (you) {
    const [x, y] = you;
    // twice the size it has on the plans, with a light edge
    YOU.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') p.rect(x - 5 + i * 2, y - 16 + j * 2, 2, 2, DREAM + (ch === 'o' ? 0 : 15)); }));
  }
  return p;
}
