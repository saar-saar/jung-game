import { MARK_SIZE } from '../art/marks.ts';

/** An evidence mark on its paper tag, bobbing above whatever it belongs to. "middle" and "bottom" are in screen pixels. */
export function drawTag(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, middle: number, bottom: number, bob: number, ink: string, paper: string) {
  const x = Math.round(middle - MARK_SIZE / 2 - 0.5);
  const y = Math.max(3, Math.round(bottom) - MARK_SIZE - 2 + bob);
  ctx.fillStyle = ink;
  ctx.fillRect(x - 3, y - 3, MARK_SIZE + 6, MARK_SIZE + 6);
  ctx.fillStyle = paper;
  ctx.fillRect(x - 2, y - 2, MARK_SIZE + 4, MARK_SIZE + 4);
  ctx.drawImage(img, x, y);
}
export const bobAt = (clock: number, phase: number, still: boolean) => (still ? 0 : Math.round(Math.sin(clock / 420 + phase)));
