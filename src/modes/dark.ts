import type { Layer } from '../world/level.ts';

type Light = NonNullable<Layer['light']>;
const LIT: Light = [400, 0];
/** Pixels over which light turns into dark. */
const EDGE = 34;
/** When each pixel of a four by four block goes dark: the order that keeps the pattern even. */
const ORDER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);

/** Darkness, in black pixels only: more of them the further you are from a light. The pattern stays with the walls, so it doesn't crawl. */
export class Dark {
  private near = LIT[0];
  private depth = LIT[1];
  private canvas?: HTMLCanvasElement;
  private image?: ImageData;

  set([near, depth]: Light = LIT) { this.near = near; this.depth = depth; }
  /** Your eyes take about a second to get used to it. */
  towards([near, depth]: Light = LIT, dt: number) {
    const k = 1 - Math.exp(-dt / 300);
    this.near += (near - this.near) * k;
    this.depth += (depth - this.depth) * k;
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number, you: { cx: number; cy: number; x: number; y: number }, lights: readonly { x: number; y: number; reach: number }[]) {
    if (this.depth < 0.03) return;
    const canvas = (this.canvas ??= document.createElement('canvas'));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; this.image = undefined; }
    const own = canvas.getContext('2d')!;
    const image = (this.image ??= own.createImageData(w, h));
    const { data } = image;
    const all = [{ x: you.x - you.cx, y: you.y - you.cy, reach: this.near }, ...lights.map((l) => ({ x: l.x - you.cx, y: l.y - you.cy, reach: l.reach }))]
      .filter((l) => l.x > -l.reach - EDGE && l.x < w + l.reach + EDGE && l.y > -l.reach - EDGE && l.y < h + l.reach + EDGE);
    for (let y = 0, i = 3; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      let past = EDGE;
      for (const l of all) { const d = Math.hypot(x - l.x, y - l.y) - l.reach; if (d < past) past = d; }
      data[i] = (past / EDGE) * this.depth > ORDER[(((y + you.cy) & 3) << 2) | ((x + you.cx) & 3)] ? 255 : 0;
    }
    own.putImageData(image, 0, 0);
    ctx.drawImage(canvas, 0, 0);
  }
}
