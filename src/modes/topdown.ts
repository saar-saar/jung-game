import { gradeMark } from '../art/marks.ts';
import { person, type Facing, type Look } from '../art/people.ts';
import { drawStray } from '../art/strays.ts';
import { FLAMES, hearth, TILES } from '../art/tiles.ts';
import type { Grade } from '../content-types.ts';
import { toss } from '../strays.ts';
import { type Ahead, intoLevel, isWay, type Place, type Thing, type WorldMap } from '../world/types.ts';
import { around, arrival, isSolid, partAt, STEP, thingAt, tileAt } from '../world/world.ts';
import { DIM, drawHole, falling, GOING, type How, rowAt } from './going.ts';
import { bobAt, drawTag } from './marks.ts';

const T = 16;
const STEP_MS = 190;
/** How long you stand there before your eyes begin to close, and how long they take. */
export const DROWSY = 6000;
export const NOD = 8000;
/** How far your eyes are shut: they sag, spring open and sag again, twice, and then stay shut. */
const LIDS = [[0, 0], [0.25, 0.4], [0.31, 0.12], [0.58, 0.65], [0.64, 0.35], [1, 1]] as const;
export function lids(t: number) {
  const i = Math.max(1, LIDS.findIndex(([at]) => at >= t));
  const [[a, from], [b, to]] = [LIDS[i - 1], LIDS[i]];
  const s = (t - a) / (b - a);
  return from + (to - from) * s * s * (3 - 2 * s);
}
/** How far your shadow reaches before the fire, in pixels: at first, and once your eyes begin to close. */
const SHADOW = [20, 46];
/** Its shape, from the feet to the crown: half as wide as it is there. Below zero there is floor between the legs. */
const SHAPE = [-3, -3, -3, 3, 4, 4, 4, 4, 4, 3, 2, 3, 4, 5, 5, 5, 4, 3];
/** So long it lies still, for you to see what it is. Then it begins to move and to grow. */
export const SETTLED = 2800;
const VISITOR: Look = { hair: 1, coat: 2, legs: 0 };
interface Hooks {
  onThing(thing: Ahead): void;
  onArrive(map: WorldMap, place: Place): void;
  /** Sets foot on a square, or goes through a door on it. The tile says what that sounds like. */
  onStep(tile: string): void;
  onWay(tile: string): void;
  /** Went all the way down. The screen is dark at that moment. */
  onDescent(to: string): void;
  /** Your eyes begin to close or the floor gives way, and when that is over. */
  onDrowsy(on: boolean): void;
  /** The evidence mark to float over an entry, or null once it has been read. "life" is for the boards. */
  markFor(entryId: string): Grade | 'life' | null;
  readonly reducedMotion: boolean;
}

/** Walking about, seen from above. One square at a time, like the Game Boy games it borrows from. */
export class TopDown {
  map: WorldMap;
  x: number;
  y: number;
  facing: Facing;
  /** Looks at a fixed square instead of following the player, for the title screen. */
  lookAt: [number, number] | null = null;
  /** Room kept free above the map, in world pixels, so the buttons never cover it. */
  headroom = 0;
  place: Place;
  /** What chance has put on the ground here, until you've had a look at it or walked away. */
  stray: { id: string; x: number; y: number } | null = null;
  private readonly maps: WorldMap[];
  private readonly places: readonly Place[];
  private readonly hooks: Hooks;
  private progress = 1;
  private foot: 1 | 2 = 1;
  private fade = 0;
  private pending: (() => void) | null = null;
  private clock = 0;
  /** On your way down, and for how long. "fresh" once no key is held any more from walking there. */
  private going: { to: string; how: How; t: number; fresh: boolean } | null = null;
  /** How long you've been standing still before something that sends you to sleep. */
  private still = 0;
  /** The length of the shadow you throw, away from the fire. Without a fire beside you there is none. */
  shadow = 0;
  private away: 1 | -1 = 1;
  /** True when the player stands in the lower half of the view, so speech can go above. */
  low = false;
  private readonly sprites = new Map<string, HTMLCanvasElement>();
  private readonly turned = new Map<Thing, Facing>();

  constructor(places: readonly Place[], hooks: Hooks, at?: { map: string; x: number; y: number; facing: Facing }) {
    this.places = places;
    this.maps = places.flatMap((p) => p.maps);
    this.hooks = hooks;
    const map = this.maps.find((m) => m.id === at?.map);
    // A saved position may be stale after the map has been edited.
    const s = at && map && !isSolid(map, at.x, at.y) ? at : places[0].start;
    this.map = this.maps.find((m) => m.id === s.map)!;
    this.place = this.placeOf(this.map);
    this.x = s.x;
    this.y = s.y;
    this.facing = s.facing;
  }

  private placeOf(map: WorldMap) { return this.places.find((p) => p.maps.includes(map))!; }

  /** Comes out one step beyond a mark. */
  arrive(door: { map: string; mark: string; facing: Facing }) {
    const a = arrival(this.maps, { kind: 'door', ...door });
    Object.assign(this, { map: a.map, x: a.x, y: a.y, facing: a.facing, place: this.placeOf(a.map) });
    this.stray = this.map.outside ? toss(around(this.map, this.x, this.y, 3, 8)) : null;
    this.hooks.onArrive(this.map, this.place);
  }
  /** Starts dark and fades in, for coming back up. */
  wake() { this.fade = 1; }

  get busy() { return this.progress < 1 || this.pending !== null || this.fade > 0 || this.going !== null; }

  /** "idle" is false while something else has your attention: a page, a conversation, the title. */
  update(dt: number, held: Facing | null, idle = true) {
    this.clock += dt;
    this.doze(dt, idle && !held && !this.busy);
    this.throwShadow(dt);
    if (this.pending) {
      this.fade = Math.min(1, this.fade + dt / 180);
      if (this.fade === 1) { this.pending(); this.pending = null; }
      return;
    }
    if (this.fade > 0) { this.fade = Math.max(0, this.fade - dt / 180); return; }
    if (this.going) { if (idle) this.go(dt, held !== null); return; }
    if (this.progress < 1) {
      this.progress = Math.min(1, this.progress + dt / STEP_MS);
      if (this.progress < 1) return;
      const thing = thingAt(this.map, this.x, this.y);
      if (thing?.kind === 'door') { this.hooks.onWay(tileAt(this.map, this.x, this.y)); this.pending = () => this.arrive(thing); return; }
      if (thing?.kind === 'descent') { this.going = { to: thing.to, how: thing.how, t: 0, fresh: false }; this.hooks.onDrowsy(true); return; }
    }
    if (!held) return;
    this.facing = held;
    const [dx, dy] = STEP[held];
    if (isSolid(this.map, this.x + dx, this.y + dy)) return;
    if (this.strayAt(this.x + dx, this.y + dy)) return this.act(); // you can't step over it without looking
    this.x += dx;
    this.y += dy;
    this.progress = 0;
    this.foot = this.foot === 1 ? 2 : 1;
    this.hooks.onStep(tileAt(this.map, this.x, this.y));
  }

  /** Down you go. A new key press takes you there at once. */
  private go(dt: number, held: boolean) {
    const { going } = this;
    if (!going) return;
    going.t += dt;
    if (!held) going.fresh = true;
    if ((held && going.fresh) || going.t >= (this.hooks.reducedMotion ? DIM : GOING[going.how])) this.land(going.to);
  }
  private land(to: string) {
    this.going = null;
    this.fade = 1;
    this.pending = () => { this.hooks.onDrowsy(false); this.hooks.onDescent(to); };
  }

  /** Doing nothing, in the right spot, sends you to sleep. Anything else wakes you with a start. */
  private doze(dt: number, idle: boolean) {
    const [dx, dy] = STEP[this.facing];
    const before = thingAt(this.map, this.x + dx, this.y + dy);
    const to = idle && before?.kind === 'say' ? intoLevel(before) : undefined;
    const was = this.still;
    this.still = to ? was + dt : 0;
    if (was > DROWSY !== this.still > DROWSY) this.hooks.onDrowsy(this.still > DROWSY);
    if (to && this.still >= DROWSY + NOD) { this.still = 0; this.land(to); }
  }

  /** The one thing in the room that moves, and it gets longer while you stay. */
  private throwShadow(dt: number) {
    const fire = this.progress < 1 ? undefined : ([-1, 1] as const).find((dx) => { const t = thingAt(this.map, this.x + dx, this.y); return t?.kind === 'say' && t.doze; });
    if (fire) this.away = fire === 1 ? -1 : 1;
    const want = fire ? SHADOW[0] + (SHADOW[1] - SHADOW[0]) * Math.max(0, Math.min(1, (this.still - SETTLED) / (DROWSY - SETTLED))) : 0;
    this.shadow = Math.abs(want - this.shadow) < 0.5 ? want : this.shadow + (want - this.shadow) * Math.min(1, dt / 220);
  }

  private strayAt(x: number, y: number) { return this.stray?.x === x && this.stray.y === y; }

  /** What the player is facing, if it is something to look at, or else what they stand on. */
  ahead(): Ahead | undefined {
    const [dx, dy] = STEP[this.facing];
    if (this.strayAt(this.x + dx, this.y + dy)) return { kind: 'stray', id: this.stray!.id };
    const front = partAt(this.map, this.x + dx, this.y + dy);
    return front && !isWay(front) ? (front as Ahead) : (partAt(this.map, this.x, this.y) as Ahead | undefined);
  }

  act() {
    if (this.going) return this.land(this.going.to);
    if (this.busy) return;
    const thing = this.ahead();
    if (!thing) return;
    if (thing.kind === 'person') this.turned.set(thing, ({ up: 'down', down: 'up', left: 'right', right: 'left' } as const)[this.facing]);
    this.hooks.onThing(thing);
  }

  private sprite(name: string, make: () => { toCanvas(p: Place['palette']): HTMLCanvasElement }) {
    const key = `${this.place.id}/${name}`;
    let c = this.sprites.get(key);
    if (!c) this.sprites.set(key, (c = make().toCanvas(this.place.palette)));
    return c;
  }
  private person(name: string, look: Look, facing: Facing, frame: 0 | 1 | 2) {
    return this.sprite(`${name}/${facing}/${frame}`, () => person(look, facing, frame));
  }

  private drawShadow(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const t = this.hooks.reducedMotion ? 0 : this.clock;
    const restless = Math.max(0, Math.min(1, (this.still - SETTLED) / 900));
    const reach = Math.round(this.shadow + (Math.sin(t / 210) * 1.6 + Math.sin(t / 87) * 0.9) * restless);
    ctx.fillStyle = this.place.palette[2];
    for (let i = 0; i < reach; i++) {
      const u = i / reach;
      const wide = SHAPE[Math.floor(u * SHAPE.length)];
      const at = this.away > 0 ? x + 4 + i : x - 5 - i;
      const mid = y - Math.round(u * 3 + Math.sin(t / 330) * u * 1.4 * restless); // it falls a little up the floor
      if (wide < 0) { ctx.fillRect(at, mid + wide, 1, -wide - 1); ctx.fillRect(at, mid + 1, 1, -wide - 1); } else ctx.fillRect(at, mid - wide, 1, wide * 2);
    }
  }

  /** You, on your way down: the last to go when the house sinks, and turning round when you drop. */
  private drawGoing(ctx: CanvasRenderingContext2D, w: number, h: number, x: number, y: number, { how, t }: { how: How; t: number }) {
    if (how === 'drop') drawHole(ctx, w, h, x + T / 2, y + T / 2, t, this.place.palette);
    const { facing, size } = how === 'drop' ? falling(t) : { facing: 'down' as const, size: 1 };
    const [wide, high] = [Math.round(T * size), Math.round(T * size)];
    const left = Math.max(0, Math.min(1, (t - GOING.sink + 450) / 400)); // only for the one who stays behind
    ctx.globalAlpha = how === 'sink' ? 1 - left : 1;
    ctx.imageSmoothingEnabled = false;
    if (wide > 1) ctx.drawImage(this.person('visitor', VISITOR, facing, 0), x + Math.round((T - wide) / 2), y - 3 + Math.round((T - high) / 2), wide, high);
    ctx.globalAlpha = 1;
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const [dx, dy] = STEP[this.facing];
    const px = (this.x - dx * (1 - this.progress)) * T;
    const py = (this.y - dy * (1 - this.progress)) * T;
    const mw = this.map.rows[0].length * T;
    const mh = this.map.rows.length * T;
    const follow = (p: number, view: number, size: number, room = 0) =>
      Math.round(size + room <= view ? (size - room - view) / 2 : Math.max(-room, Math.min(size - view, p + T / 2 - view / 2)));
    const cx = follow(this.lookAt ? this.lookAt[0] * T : px, w, mw);
    const cy = this.lookAt ? this.lookAt[1] * T : follow(py, h, mh, this.headroom);

    this.low = py - cy > h * 0.5;

    ctx.fillStyle = this.place.palette[0];
    ctx.fillRect(0, 0, w, h);
    const floats: [HTMLCanvasElement, number, number][] = [];
    const moving = this.hooks.reducedMotion ? null : this.going;
    const lowest = Math.min(this.map.rows.length - 1, Math.floor((cy + h) / T));
    const highest = Math.max(0, Math.floor(cy / T));
    for (let y = highest; y <= lowest; y++) {
      const last = lowest - highest + 1;
      const row = moving?.how === 'sink' ? rowAt(moving.t, y === this.y ? last : lowest - y, last) : null;
      if (row?.gone) continue;
      ctx.save();
      if (row) { ctx.translate(row.dx, Math.round(row.dy * h)); ctx.globalAlpha = row.light; }
      for (let x = Math.max(0, Math.floor(cx / T)); x <= Math.min(this.map.rows[0].length - 1, (cx + w) / T); x++) {
        const tile = tileAt(this.map, x, y);
        ctx.drawImage(this.sprite(tile, () => TILES[tile].draw()), x * T - cx, y * T - cy);
        const thing = thingAt(this.map, x, y);
        if (this.still > SETTLED && !this.hooks.reducedMotion && thing?.kind === 'say' && thing.doze) {
          const n = Math.floor(this.clock / 170) % FLAMES.length;
          ctx.drawImage(this.sprite(`flames/${n}`, () => hearth(n)), x * T - cx, y * T - cy);
        }
        if (thing?.kind === 'person') ctx.drawImage(this.person(thing.name, thing.look, this.turned.get(thing) ?? thing.facing, 0), x * T - cx, y * T - cy - 3);
        if (this.strayAt(x, y)) {
          ctx.drawImage(this.sprite(`stray/${this.stray!.id}`, () => drawStray(this.stray!.id)), x * T - cx, y * T - cy);
          // a glint, so it's noticed
          if (!this.hooks.reducedMotion && this.clock % 1900 < 170) { ctx.fillStyle = this.place.palette[3]; ctx.fillRect(x * T - cx + 12, y * T - cy, 1, 5); ctx.fillRect(x * T - cx + 10, y * T - cy + 2, 5, 1); }
        }
        const grade = thing?.kind === 'entry' ? this.hooks.markFor(thing.id) : thing?.kind === 'life' ? this.hooks.markFor('life') : null;
        if (grade) floats.push([this.sprite(`mark/${grade}`, () => gradeMark(grade)), x, y]);
      }
      ctx.restore();
    }
    if (this.shadow > 0) this.drawShadow(ctx, Math.round(px - cx) + T / 2, Math.round(py - cy) + 10);
    if (moving) return this.drawGoing(ctx, w, h, Math.round(px - cx), Math.round(py - cy), moving);
    const frame = this.progress < 1 && this.progress > 0.2 && this.progress < 0.8 ? this.foot : 0;
    ctx.drawImage(this.person('visitor', VISITOR, this.facing, frame), Math.round(px - cx), Math.round(py - cy) - 3);
    for (const [img, x, y] of floats) {
      drawTag(ctx, img, x * T - cx + T / 2, y * T - cy, bobAt(this.clock, x, this.hooks.reducedMotion), this.place.palette[0], this.place.palette[3]);
    }
    if (this.still > DROWSY) {
      const t = Math.min(1, (this.still - DROWSY) / NOD);
      ctx.fillStyle = this.place.palette[0];
      if (this.hooks.reducedMotion) {
        ctx.globalAlpha = t;
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 1;
      } else {
        // The lids meet at what you're looking at, so that's the last you see of the room.
        const [ex, ey] = [(this.x + dx) * T - cx + T / 2, (this.y + dy) * T - cy + T / 2];
        const shut = lids(t);
        for (let x = 0; x < w; x += 4) {
          const corner = ((x - ex) / Math.max(ex, w - ex)) ** 2 * 0.55 * (1 - shut);
          const share = shut + corner * Math.min(1, shut * 4);
          const [top, foot] = [Math.round((ey * share) / 2) * 2, Math.round(((h - ey) * share) / 2) * 2];
          ctx.fillRect(x, 0, 4, top);
          ctx.fillRect(x, h - foot, 4, foot);
        }
      }
    }
    const dim = Math.max(this.fade, this.going ? Math.min(1, this.going.t / DIM) : 0);
    if (dim > 0) {
      ctx.globalAlpha = dim;
      ctx.fillStyle = this.place.palette[0];
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }
  }
}
