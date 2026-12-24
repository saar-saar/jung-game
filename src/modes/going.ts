/** How the two ways down look while you go: a house that lets go of its floors, and a hole that lets you fall. */
import type { Facing } from '../art/people.ts';
import type { Palette } from '../art/pixels.ts';

export type How = 'sink' | 'drop';
/** From lying down or stepping on the hatch until it is dark. */
export const GOING: Record<How, number> = { sink: 3300, drop: 2900 };
/** The same with reduced motion, where it only gets dark. */
export const DIM = 1400;

const clamp = (v: number) => Math.max(0, Math.min(1, v));
/** Always the same number between 0 and 1 for the same n, so nothing flickers. */
const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

/** A row of the room trembles, lets go and falls. The lowest goes first. */
const FIRST = 350;
/** Between one row and the next, or less on a tall screen, so that it never takes longer than this altogether. */
const NEXT = 130;
const ALL = 1900;
const TREMBLE = 260;
const FALL = 750;
/** Where a row has got to: "nth" counts from the bottom of the screen, up to "last", which is the row you are on. */
export function rowAt(t: number, nth: number, last: number) {
  const since = t - FIRST - nth * Math.min(NEXT, ALL / last);
  const u = clamp(since / FALL);
  return { dx: since > -TREMBLE && since < 0 ? (Math.floor(since / 45) % 2 === 0 ? 1 : 0) : 0, dy: u * u, gone: u === 1, light: 1 - u * 0.75 };
}

const ROUND: readonly Facing[] = ['down', 'left', 'up', 'right'];
/** How you go down the hole: turning round, smaller and smaller. */
export function falling(t: number) {
  const u = clamp((t - 700) / (GOING.drop - 900));
  return { facing: ROUND[Math.floor((t * (0.6 + u)) / 190) % 4], size: 1 - u ** 1.6 };
}

/** The hatch, wider and wider, with rock going up past you inside it. */
export function drawHole(ctx: CanvasRenderingContext2D, w: number, h: number, x: number, y: number, t: number, palette: Palette) {
  const u = clamp(t / (GOING.drop - 500));
  const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 12;
  const r = 7 + (far - 7) * u * u * (3 - 2 * u);
  const half = (line: number) => {
    const dy = line - y;
    if (Math.abs(dy) >= r) return 0;
    const restless = (Math.sin(line / 5 + t / 130) * 2.2 + Math.sin(line / 11 - t / 210) * 2.8) * Math.min(1, r / 30);
    return Math.max(0, Math.round((Math.sqrt(r * r - dy * dy) + restless) / 2) * 2);
  };
  ctx.fillStyle = palette[0];
  for (let line = Math.max(0, Math.floor(y - r)); line < Math.min(h, y + r); line++) {
    const wide = half(line);
    if (wide) ctx.fillRect(x - wide, line, wide * 2, 1);
  }
  ctx.fillStyle = palette[1];
  for (let i = 0; i < 46; i++) {
    const at = Math.round((hash(i) * w) / 3) * 3;
    const long = 5 + Math.round(hash(i + 90) * 13);
    const top = Math.round(h + 20 - ((hash(i + 40) * (h + 40) + t * (0.09 + hash(i + 70) * 0.16)) % (h + 40)));
    for (let line = Math.max(0, top); line < Math.min(h, top + long); line++) if (Math.abs(at - x) < half(line) - 3) ctx.fillRect(at, line, 1, 1);
  }
}
