/** Running, jumping and climbing for the side-view level. No drawing and no clock, so it can be tested on its own. */
export const CELL = 16;
export const BODY_W = 10;
export const BODY_H = 22;
const RUN = 92;
const PUSH = 900;
const GRAVITY = 820;
const JUMP = 282;
const CLIMB = 78;
const MAX_FALL = 330;
/** Seconds of grace: jumping just after stepping off an edge, or pressing just before landing. */
const GRACE = 0.1;

/** A ledge holds you from above and lets you through from below. */
export type Cell = 'air' | 'solid' | 'ledge' | 'ladder';
export type Cells = (cx: number, cy: number) => Cell;
export interface Held { left: boolean; right: boolean; up: boolean; down: boolean; jump: boolean }
export interface Body {
  /** Top left corner, in pixels. */
  x: number; y: number;
  vx: number; vy: number;
  facing: 1 | -1;
  ground: boolean;
  climbing: boolean;
  jumpWasHeld: boolean;
  sinceGround: number;
  sincePress: number;
}

export const bodyAt = (cx: number, cy: number, climbing = false): Body => ({
  x: cx * CELL + (CELL - BODY_W) / 2, y: (cy + 1) * CELL - BODY_H, vx: 0, vy: 0, facing: 1,
  ground: !climbing, climbing, jumpWasHeld: false, sinceGround: 0, sincePress: 9,
});
export const centre = (b: Body): [number, number] => [b.x + BODY_W / 2, b.y + BODY_H / 2];
/** The square a body stands in, taken at the shins. */
export const cellOf = (b: Body): [number, number] => [Math.floor((b.x + BODY_W / 2) / CELL), Math.floor((b.y + BODY_H - 2) / CELL)];
const row = (y: number) => Math.floor(y / CELL);

export function step(b: Body, held: Held, cells: Cells, dt: number) {
  b.sincePress = held.jump && !b.jumpWasHeld ? 0 : b.sincePress + dt;
  b.jumpWasHeld = held.jump;
  const col = Math.floor((b.x + BODY_W / 2) / CELL);
  const ladderAt = (y: number) => cells(col, row(y)) === 'ladder';

  if (!b.climbing) {
    const onIt = ladderAt(b.y + BODY_H / 2) || ladderAt(b.y + BODY_H - 1);
    if (held.up && onIt) b.climbing = true;
    else if (held.down && (b.ground ? ladderAt(b.y + BODY_H + 1) : onIt)) { b.climbing = true; if (b.ground) b.y += 2; }
  }
  if (b.climbing) return climb(b, held, cells, dt, col);

  const want = (Number(held.right) - Number(held.left)) * RUN;
  if (want) b.facing = want > 0 ? 1 : -1;
  b.vx += Math.max(-PUSH * dt, Math.min(PUSH * dt, want - b.vx));
  if (b.sincePress < GRACE && (b.ground || b.sinceGround < GRACE)) {
    b.vy = -JUMP;
    b.sincePress = b.sinceGround = 9;
  }
  if (!held.jump && b.vy < -JUMP / 2.5) b.vy = -JUMP / 2.5; // let go early for a small hop
  b.vy = Math.min(MAX_FALL, b.vy + GRAVITY * dt);

  b.x += b.vx * dt;
  for (let y = row(b.y); y <= row(b.y + BODY_H - 0.01); y++) {
    const side = b.vx > 0 ? Math.floor((b.x + BODY_W) / CELL) : Math.floor(b.x / CELL);
    if (cells(side, y) !== 'solid') continue;
    b.x = b.vx > 0 ? side * CELL - BODY_W - 0.001 : (side + 1) * CELL;
    b.vx = 0;
    break;
  }

  const feet = b.y + BODY_H;
  b.y += b.vy * dt;
  b.ground = false;
  const [left, right] = [Math.floor(b.x / CELL), Math.floor((b.x + BODY_W - 0.01) / CELL)];
  for (let x = left; x <= right; x++) {
    if (b.vy < 0) {
      if (cells(x, row(b.y)) !== 'solid') continue;
      b.y = (row(b.y) + 1) * CELL;
      b.vy = 0;
      continue;
    }
    const under = row(b.y + BODY_H);
    const top = under * CELL;
    if (feet > top + 0.01 || !holds(cells, x, under)) continue;
    b.y = top - BODY_H;
    b.vy = 0;
    b.ground = true;
  }
  b.sinceGround = b.ground ? 0 : b.sinceGround + dt;
}

/** Whether a square can be stood on. The top of a ladder can. */
export function holds(cells: Cells, x: number, y: number) {
  const c = cells(x, y);
  return c === 'solid' || c === 'ledge' || (c === 'ladder' && cells(x, y - 1) !== 'ladder');
}

function climb(b: Body, held: Held, cells: Cells, dt: number, col: number) {
  b.x = col * CELL + (CELL - BODY_W) / 2;
  b.vx = 0;
  b.vy = 0;
  b.ground = false;
  const sideways = Number(held.right) - Number(held.left);
  const vertical = Number(held.down) - Number(held.up);
  if (b.sincePress < GRACE || (sideways && !vertical)) {
    b.climbing = false;
    if (b.sincePress < GRACE) b.vy = -JUMP * 0.6;
    b.sincePress = 9;
    if (sideways) { b.facing = sideways > 0 ? 1 : -1; b.vx = sideways * RUN; }
    return;
  }
  const next = b.y + vertical * CLIMB * dt;
  if (vertical < 0 && cells(col, row(next + BODY_H - 1)) !== 'ladder') {
    // Off the top: stand on it.
    b.y = (row(next + BODY_H - 1) + 1) * CELL - BODY_H;
    b.climbing = false;
    b.ground = true;
    b.sinceGround = 0;
    return;
  }
  if (vertical > 0 && cells(col, row(next + BODY_H)) !== 'ladder' && row(next + BODY_H) > row(b.y + BODY_H - 1)) {
    const under = row(next + BODY_H);
    b.climbing = false;
    if (cells(col, under) === 'air') return;
    b.y = under * CELL - BODY_H;
    b.ground = true;
    return;
  }
  b.y = next;
}
