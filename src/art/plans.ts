/** Small drawings for the map panel: every room at a quarter of its size. The lake is in lake.ts. */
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
export const YOU = ['.xxx.', 'xooox', 'xooox', 'xxoxx', 'xooox', 'xooox', 'xoxox', 'xxxxx'];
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
