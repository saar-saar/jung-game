/**
 * A small drawing surface. Every pixel is a number in a palette, -1 is transparent. The waking world uses four shades,
 * 0 the darkest and 3 the lightest. The descent uses sixteen colours (src/art/ega.ts).
 */
export type Shade = -1 | 0 | 1 | 2 | 3;
export type Palette = readonly [string, string, string, string];

export class Pixels {
  readonly data: Int8Array;
  readonly w: number;
  readonly h: number;
  constructor(w = 16, h = 16, fill = -1) {
    this.w = w;
    this.h = h;
    this.data = new Int8Array(w * h).fill(fill);
  }
  set(x: number, y: number, c: number) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.data[y * this.w + x] = c;
    return this;
  }
  rect(x: number, y: number, w: number, h: number, c: number) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c);
    return this;
  }
  /** Outline of a box. */
  box(x: number, y: number, w: number, h: number, c: number) {
    return this.rect(x, y, w, 1, c).rect(x, y + h - 1, w, 1, c).rect(x, y, 1, h, c).rect(x + w - 1, y, 1, h, c);
  }
  /** Scattered single pixels, written as "x,y x,y". */
  dots(list: string, c: number) {
    for (const p of list.split(' ')) {
      const [x, y] = p.split(',').map(Number);
      this.set(x, y, c);
    }
    return this;
  }
  /** Filled ellipse around a centre. */
  oval(cx: number, cy: number, rx: number, ry: number, c: number) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) this.set(x, y, c);
    }
    return this;
  }
  /** Rows of text, one character per pixel, using a character-to-shade key. Unknown characters are skipped. */
  stamp(rows: string[], key: Record<string, number>, ox = 0, oy = 0) {
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch in key) this.set(ox + x, oy + y, key[ch]); }));
    return this;
  }
  over(other: Pixels) {
    other.data.forEach((c, i) => { if (c >= 0) this.data[i] = c; });
    return this;
  }
  mirrored() {
    const out = new Pixels(this.w, this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) out.data[y * this.w + x] = this.data[y * this.w + this.w - 1 - x];
    return out;
  }
  toCanvas(palette: readonly string[]): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = this.w;
    canvas.height = this.h;
    const ctx = canvas.getContext('2d')!;
    const img = ctx.createImageData(this.w, this.h);
    const rgb = palette.map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
    this.data.forEach((c, i) => { if (c >= 0) img.data.set([...rgb[c], 255], i * 4); });
    ctx.putImageData(img, 0, 0);
    return canvas;
  }
}
