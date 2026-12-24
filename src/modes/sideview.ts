import { figure, kneeling, placeOf, scene, visitor, type Kneeling, type Pose } from '../art/below.ts';
import { EGA, EGA_SHADES } from '../art/ega.ts';
import { gradeMark } from '../art/marks.ts';
import type { Pixels } from '../art/pixels.ts';
import type { Grade } from '../content-types.ts';
import type { Door, Layer, Level, Look, Placed } from '../world/level.ts';
import type { Effect, Ground } from '../sound/synth.ts';
import type { Sight } from '../world/types.ts';
import { BODY_H, BODY_W, bodyAt, CELL, cellOf, centre, holds, step, type Body, type Held } from './body.ts';
import { bobAt, drawTag } from './marks.ts';
import { Dark } from './dark.ts';

const STEP_S = 1 / 120;
const REACH = 22;
const UNDERFOOT: Record<Look, Ground> = { stage: 'wood', cellar: 'wood', deep: 'stone', attic: 'wood', salon: 'wood', hall: 'stone', vault: 'stone', cave: 'path', divan: 'stone' };
/** How long it takes to get all the way down, in milliseconds. Further than that it doesn't go. */
const DOWN = 1300;

interface Hooks {
  onThing(thing: Sight): void;
  onLayer(layer: Layer): void;
  /** Walked or climbed out. The screen is dark at that moment. */
  onOut(door: Door): void;
  markFor(entryId: string): Grade | null;
  onStep(ground: Ground): void;
  onSound(name: Effect): void;
  readonly reducedMotion: boolean;
}

/** The levels seen from the side, with jumping and climbing. Everything that moves is worked out in body.ts. */
export class SideView {
  level: Level;
  body: Body;
  low = false;
  headroom = 0;
  private readonly hooks: Hooks;
  private layer: Layer;
  private fade = 1;
  private leaving: Door | null = null;
  private clock = 0;
  private spare = 0;
  private walked = 0;
  /** How far into kneeling, from 0 to DOWN. */
  private bent = 0;
  private view = { x: 0, y: 0, set: false };
  private readonly pictures = new Map<string, HTMLCanvasElement>();
  private readonly dark = new Dark();

  constructor(level: Level, hooks: Hooks) {
    this.hooks = hooks;
    this.level = level;
    this.layer = level.layers[0];
    this.body = this.beginning();
  }
  private beginning() {
    const { x, y, climbing = false } = this.level.plan.start;
    return bodyAt(x, y, climbing);
  }

  /** Goes in at the beginning, or at a square remembered from last time if it can still be stood on. */
  enter(level: Level, at?: { x: number; y: number }) {
    this.level = level;
    // Whoever slept below the slab has already opened it.
    level.open = !!at && at.y > level.rows.findIndex((r) => r.includes('S'));
    const known = at && level.cellAt(at.x, at.y) === 'air' && holds(level.cellAt, at.x, at.y + 1) && level.markAt(at.x, at.y)?.thing.kind !== 'door';
    this.body = known ? bodyAt(at.x, at.y) : this.beginning();
    this.fade = 1;
    this.leaving = null;
    this.bent = 0;
    this.view.set = false;
    this.layer = level.layerAt(cellOf(this.body)[1]);
    this.dark.set(this.layer.light);
    this.hooks.onLayer(this.layer);
  }
  /** Fades out and leaves by a given way. */
  leave(door: Door) { this.leaving ??= door; }

  /** Shows the scene at once, for the title screen. */
  show() { this.fade = 0; }

  get busy() { return this.leaving !== null || this.fade > 0.5; }

  update(dt: number, held: Held) {
    this.clock += dt;
    this.dark.towards(this.layer.light, dt);
    if (this.leaving) {
      this.fade = Math.min(1, this.fade + dt / 260);
      if (this.fade === 1) this.hooks.onOut(this.leaving);
      return;
    }
    this.fade = Math.max(0, this.fade - dt / 260);
    const before = this.body.x + this.body.y;
    const { ground, climbing, vy } = this.body;
    const paces = Math.floor(this.walked / 18);
    this.kneel(dt, held);
    for (this.spare += dt / 1000; this.spare >= STEP_S; this.spare -= STEP_S) step(this.body, held, this.level.cellAt, STEP_S);
    this.walked += Math.abs(this.body.x + this.body.y - before);
    if (Math.floor(this.walked / 18) > paces) {
      if (this.body.climbing) this.hooks.onSound('rung');
      else if (this.body.ground && ground) this.hooks.onStep(UNDERFOOT[this.layer.look]);
    }
    if ((ground || climbing) && !this.body.ground && this.body.vy < -60) this.hooks.onSound('jump');
    if (!ground && !climbing && this.body.ground && vy > 120) this.hooks.onSound('land');
    const [x, y] = cellOf(this.body);
    const here = this.level.markAt(x, y)?.thing;
    if (here?.kind === 'door') this.leave(here);
    const layer = this.level.layerAt(y);
    if (layer !== this.layer && this.body.ground) { this.layer = layer; this.hooks.onLayer(layer); }
  }

  /** Down, beside a figure that kneels, is kneeling with it. Letting go is getting up, and walking off is always possible. */
  private kneel(dt: number, held: Held) {
    const b = this.body;
    const beside = held.down && b.ground && !held.left && !held.right && !held.jump ? this.beside() : undefined;
    if (!beside?.kneel) {
      this.bent = held.left || held.right || held.jump || this.hooks.reducedMotion ? 0 : Math.max(0, this.bent - dt * 3);
      return;
    }
    const aside = beside.x * CELL + (CELL - BODY_W) / 2 - b.x;
    b.x += Math.sign(aside) * Math.min(Math.abs(aside), dt * 0.06);
    b.facing = (beside.aside ?? 0) < 0 ? -1 : 1;
    this.bent = this.hooks.reducedMotion ? DOWN : Math.min(DOWN, this.bent + dt);
  }

  /** The nearest thing within arm's reach. */
  ahead() { return this.beside()?.thing as Sight | undefined; }
  private beside(): Placed | undefined {
    if (this.body.climbing) return;
    const [bx, by] = centre(this.body);
    let best: Placed | undefined;
    let least = REACH;
    for (const m of this.level.placed) {
      if (m.thing.kind === 'door' || (m.lifts && this.level.open)) continue;
      const [dx, dy] = [Math.abs(m.x * CELL + CELL / 2 - bx), Math.abs(m.y * CELL + CELL / 2 - by)];
      if (dy < 18 && dx < least) { least = dx; best = m; }
    }
    return best;
  }
  act() {
    const mark = this.busy ? undefined : this.beside();
    if (!mark) return;
    this.hooks.onThing(mark.thing as Sight);
    if (mark.lifts) { this.level.open = true; this.hooks.onSound('gate'); }
  }

  private picture(name: string, make: () => Pixels, palette: readonly string[] = EGA) {
    let c = this.pictures.get(name);
    if (!c) this.pictures.set(name, (c = make().toCanvas(palette)));
    return c;
  }
  private pose(): Pose | Kneeling {
    const b = this.body;
    if (this.bent > 0) return this.bent < 450 ? 'heels' : this.bent < DOWN ? 'lean' : 'low';
    if (b.climbing) return Math.floor(this.walked / 10) % 2 ? 'climbA' : 'climbB';
    if (!b.ground) return 'jump';
    return Math.abs(b.vx) < 12 ? 'stand' : (['strideA', 'stand', 'strideB', 'stand'] as const)[Math.floor(this.walked / 9) % 4];
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const level = this.picture(`scene/${this.level.id}/${this.level.open}`, () => scene(this.level));
    const [bx, by] = centre(this.body);
    // Centred when the window is larger than the level, otherwise following the player.
    const aim = (p: number, view: number, size: number, room = 0) => (size + room <= view ? (size - room - view) / 2 : Math.max(-room, Math.min(size - view, p - view / 2)));
    const to = { x: aim(bx, w, level.width), y: aim(by, h, level.height, this.headroom) };
    const ease = this.view.set && !this.hooks.reducedMotion ? 0.16 : 1;
    this.view = { x: this.view.x + (to.x - this.view.x) * ease, y: this.view.y + (to.y - this.view.y) * ease, set: true };
    const [cx, cy] = [Math.round(this.view.x), Math.round(this.view.y)];
    this.low = by - cy > h * 0.55;

    ctx.fillStyle = EGA[0];
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(level, -cx, -cy);
    if (!this.hooks.reducedMotion) this.twinkle(ctx, cx, cy, w, h);

    const paint = (m: Placed) => {
      if (!m.figure) return;
      const name = m.lifts && this.level.open ? 'slab' : m.figure;
      const img = this.picture(name, () => figure(name));
      const [x, y] = placeOf({ w: img.width, h: img.height }, m.x, m.y, m.aside);
      ctx.drawImage(img, x - cx, y - cy);
    };
    this.level.placed.forEach(paint);

    const pose = this.pose();
    const img = this.picture(`visitor/${pose}`, () => (pose === 'heels' || pose === 'lean' || pose === 'low' ? kneeling(pose) : visitor(pose)));
    const [px, py] = [Math.round(this.body.x) - ((img.width - BODY_W) >> 1) - cx, Math.round(this.body.y) - (img.height - BODY_H) - cy];
    ctx.save();
    if (this.body.facing < 0 && !this.body.climbing) { ctx.translate(px * 2 + img.width, 0); ctx.scale(-1, 1); }
    ctx.drawImage(img, px, py);
    ctx.restore();
    this.dark.draw(ctx, w, h, { cx, cy, x: bx, y: by }, this.level.lights);

    const near = this.ahead();
    for (const m of this.level.placed) {
      if (m.thing.kind === 'door') continue;
      const grade = m.thing.kind === 'entry' ? this.hooks.markFor(m.thing.id) : null;
      const tall = Math.max(26, m.figure && !m.aside ? this.picture(m.figure, () => figure(m.figure!)).height : 0); // never over your face
      const [x, y] = [m.x * CELL + CELL / 2 - cx, (m.y + 1) * CELL - tall - cy];
      if (grade) drawTag(ctx, this.picture(`mark/${grade}`, () => gradeMark(grade), EGA_SHADES), x, y - 2, bobAt(this.clock, m.x, this.hooks.reducedMotion), EGA[0], EGA[15]);
      if (m.thing === near) { // an arrow where you can stop and look
        const ay = Math.round(y) - (grade ? 22 : 6);
        ctx.fillStyle = EGA[0]; ctx.fillRect(x - 5, ay - 1, 11, 4); ctx.fillRect(x - 3, ay + 3, 7, 2); ctx.fillRect(x - 1, ay + 5, 3, 2);
        ctx.fillStyle = EGA[14]; ctx.fillRect(x - 4, ay, 9, 2); ctx.fillRect(x - 2, ay + 2, 5, 2); ctx.fillRect(x, ay + 4, 1, 2);
      }
    }
    if (this.fade > 0) {
      ctx.globalAlpha = this.fade;
      ctx.fillStyle = EGA[0];
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }
  }

  /** Moving light on the pool, and a few stars that come and go. */
  private twinkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number) {
    const deep = this.level.layers.find((l) => l.look === 'deep');
    if (deep) for (let i = 0; i < 26; i++) {
      if (Math.sin(this.clock / 900 + i * 2.1) < 0.72) continue;
      const [x, y] = [((i * 197) % 600) + 20 - cx, (deep.from + 3) * CELL + ((i * 83) % 150) - cy];
      if (x < 0 || y < 0 || x > w || y > h) continue;
      if (this.level.cellAt(Math.floor((x + cx) / CELL), Math.floor((y + cy) / CELL)) !== 'air') continue;
      ctx.fillStyle = EGA[i % 3 ? 11 : 15];
      ctx.fillRect(x, y, 1, 1);
    }
    this.level.rows.forEach((r, y) => [...r].forEach((ch, x) => {
      if (ch !== 'w') return;
      ctx.fillStyle = EGA[11];
      ctx.fillRect(x * CELL + ((this.clock / 90 + x * 5) % 12) - cx, y * CELL + 7 - cy, 4, 1);
      ctx.fillRect(x * CELL + ((this.clock / 140 + x * 7) % 11) - cx, y * CELL + 11 - cy, 3, 1);
    }));
  }
}
