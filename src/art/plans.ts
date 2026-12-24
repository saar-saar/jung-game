/** Small drawings for the map panel: every room at a quarter of its size, and the lake with the places along it. */
import { levelById } from '../world/levels.ts';
import type { Room } from '../world/rooms.ts';
import { TILES } from './tiles.ts';
import { Pixels } from './pixels.ts';
import { PLACES } from '../world/places.ts';

/** Pixels per map square, and how much a plan is enlarged on screen. The widest maps get the smaller step. */
export const PLAN = 4;
export const zoomOf = (room: Room) => (room.rows[0].length > 35 ? 2 : 3);

/** Four by four pixels that keep the character of a tile: each takes the commonest shade of the block it stands for. */
function shrink(tile: Pixels): Pixels {
  const out = new Pixels(PLAN, PLAN);
  for (let y = 0; y < PLAN; y++) for (let x = 0; x < PLAN; x++) {
    const count = [0, 0, 0, 0];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const c = tile.data[(y * 4 + j) * tile.w + x * 4 + i];
      if (c >= 0) count[c]++;
    }
    out.set(x, y, count.indexOf(Math.max(...count)));
  }
  return out;
}
const small = new Map<string, Pixels>();
const smallTile = (ch: string) => {
  if (!small.has(ch)) small.set(ch, shrink(TILES[ch].draw()));
  return small.get(ch)!;
};
const YOU = ['.xxx.', 'xooox', 'xooox', 'xxoxx', 'xooox', 'xooox', 'xoxox', 'xxxxx'];
/** The visitor, small, with a light edge so it stands out on anything. */
export const drawYou = (p: Pixels, x: number, y: number) => p.stamp(YOU, { o: 0, x: 3 }, Math.round(x) - 2, Math.round(y) - 7);

export function roomPlan(room: Room, you?: { x: number; y: number }): Pixels {
  const p = new Pixels(room.rows[0].length * PLAN, room.rows.length * PLAN, 3);
  const level = levelById(room.map);
  const map = PLACES.flatMap((pl) => pl.maps).find((m) => m.id === room.map);
  room.rows.forEach((row, y) => [...row].forEach((ch, x) => {
    const [px, py] = [x * PLAN, y * PLAN];
    if (level) {
      const cell = level.cellAt(x, y + room.from);
      if (cell === 'solid') p.rect(px, py, PLAN, PLAN, 0);
      if (cell === 'ledge') p.rect(px, py, PLAN, 2, 1);
      if (cell === 'ladder') p.rect(px, py, 1, PLAN, 1).rect(px + 3, py, 1, PLAN, 1).rect(px, py + 1, PLAN, 1, 1);
      if (ch === 'w') p.rect(px, py, PLAN, 2, 2);
      return;
    }
    smallTile(map!.marks[ch]?.tile ?? ch).data.forEach((c, i) => p.set(px + (i % PLAN), py + Math.floor(i / PLAN), c));
  }));
  return you ? drawYou(p, you.x * PLAN + 2, you.y * PLAN + 4) : p;
}

export const LAKE = { w: 268, h: 66 };
/** Where each place stands on the drawing of the lake, and where its name goes. A map without a name of its own only shows you standing there. */
export const ON_LAKE: Record<string, { x: number; y: number; label?: [number, number] }> = {
  burgholzli: { x: 32, y: 24, label: [17, 2] },
  shore: { x: 82, y: 24, label: [68, 9] },
  kusnacht: { x: 130, y: 21, label: [114, 2] },
  below: { x: 143, y: 33, label: [124, 37] },
  // you're asleep at the hospital
  dream: { x: 32, y: 24, label: [20, 38] },
  upper: { x: 184, y: 25 },
  bollingen: { x: 219, y: 27, label: [199, 5] },
};

/** The lake from the south-west, with Zurich on the left. A sketch: the order along the shore is right, distances are not. */
export function lakeMap(at?: string): Pixels {
  const { w, h } = LAKE;
  const p = new Pixels(w, h, 2);
  const shore = (x: number) => {
    const bend = 27 + 5 * Math.sin((x - 20) / 48);
    if (x < 14 || x > 256) return null;
    // The main lake, the narrows, and the upper lake beyond them.
    const half = x < 196 ? 16 * Math.sqrt(Math.max(0, 1 - ((x - 105) / 92) ** 4)) : x < 204 ? 1.5 : 8 * Math.sqrt(Math.max(0, 1 - ((x - 230) / 27) ** 4));
    const middle = bend + (x < 204 ? 13 : 12);
    return [Math.round(middle - half), Math.round(middle + half)] as const;
  };
  // far hills, grass, trees
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
    const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    const r = n - Math.floor(n);
    if (r < 0.025) p.set(x, y, 1); else if (r > 0.985) p.set(x, y, 3);
  }
  for (let x = 0; x < w; x++) {
    const s = shore(x);
    if (!s || s[1] <= s[0]) continue;
    p.rect(x, s[0] - 1, 1, s[1] - s[0] + 3, 0).rect(x, s[0], 1, s[1] - s[0] + 1, 1);
  }
  for (let y = 20; y < h; y += 4) for (let x = (y * 7) % 13; x < w; x += 17) {
    const s = shore(x), e = shore(x + 5);
    if (s && e && y > s[0] + 2 && y < s[1] - 1 && y > e[0] + 2 && y < e[1] - 1) p.rect(x, y, 5, 1, 2);
  }
  // the path along the shore
  for (let x = 32; x < 226; x++) {
    const s = shore(x) ?? shore(200)!;
    const y = Math.min(s[0] - 4, x > 190 && x < 212 ? 31 : 99);
    p.rect(x, y - 1, 1, 2, 3);
  }
  const tree = (x: number, y: number) => p.oval(x, y, 3, 3, 0).oval(x, y, 2, 2, 1).rect(x - 1, y + 3, 1, 2, 0);
  for (const [x, y] of [[8, 16], [58, 14], [112, 15], [153, 14], [161, 17], [250, 17], [259, 23], [12, 56], [31, 59], [206, 50], [214, 54], [250, 55]]) tree(x, y);
  // the hospital
  p.rect(18, 12, 28, 4, 0).rect(18, 16, 28, 6, 3).box(18, 16, 28, 7, 0).rect(31, 18, 2, 4, 0);
  for (let x = 20; x < 45; x += 3) if (x < 29 || x > 34) p.rect(x, 18, 1, 2, 0);
  // the house in Küsnacht with its stair tower, and the boathouse
  p.rect(122, 11, 16, 3, 0).rect(122, 14, 16, 5, 3).box(122, 13, 16, 7, 0).rect(124, 16, 1, 2, 0).rect(135, 16, 1, 2, 0)
    .stamp(['...o...', '..ooo..', '.ooooo.', 'ooooooo', '.o333o.', '.o3o3o.', '.o333o.', '.o3o3o.', '.o333o.', '.oo0oo.'], { o: 0, 3: 3, 0: 0 }, 127, 10);
  p.rect(139, 20, 9, 2, 0).rect(140, 21, 7, 6, 3).box(140, 21, 7, 6, 0).rect(142, 23, 3, 4, 0);
  // Bollingen: a wide round tower, a slender one, and a low roof between them
  p.stamp([
    '.....o...............', '....ooo..........o...', '...ooooo........ooo..', '..ooooooo......ooooo.', '.ooooooooo....ooooooo', 'ooooooooooo....o3o3o.', '.o3333333ooooooo333o.', '.o33o3o33ooooooo3o3o.', '.o33333333333333333o.', '.o33o3o33o33o33o3o3o.', '.o33333333333333333o.', '.ooooooooooooooooooo.',
  ], { o: 0, 3: 3 }, 226, 13);
  // the boat, on its way up
  p.stamp(['..o..', '..xo.', '.oooo', 'xxxxx', '.ooo.'], { o: 0, x: 3 }, 214, 34).rect(206, 37, 6, 1, 3).rect(208, 39, 4, 1, 3);
  const here = at && ON_LAKE[at];
  if (here) drawYou(p, here.x, here.y + 6);
  return p;
}
