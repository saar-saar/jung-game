/** A level seen from the side: what it is made of, and how to ask it what is where. The levels themselves are in descent.ts, dream.ts and hall.ts. */
import type { FigureName } from '../art/below.ts';
import { CELL, type Cell } from '../modes/body.ts';
import type { TuneId } from '../sound/music.ts';
import type { Air } from '../sound/synth.ts';
import type { Thing } from './types.ts';

export type Door = Extract<Thing, { kind: 'door' }>;
export type BelowThing = Extract<Thing, { kind: 'entry' | 'say' | 'door' }>;
export interface BelowMark { thing: BelowThing; figure?: FigureName; /** Squares between the mark and its figure. */ aside?: number; ladder?: boolean; /** Stopping here opens the slab in the floor ("S"). */ lifts?: true; /** How far it shines in the dark, in pixels. */ glow?: number; /** Hold down here to kneel beside the figure. */ kneel?: true }
export type Look = 'stage' | 'cellar' | 'deep' | 'attic' | 'salon' | 'hall' | 'vault' | 'cave' | 'divan';
export interface Layer {
  name: string;
  /** Its first row. */
  from: number;
  look: Look;
  air: readonly Air[];
  /** How many half steps lower the music plays here. */
  sink: number;
  /** How far you can see, in pixels, and how much of what is beyond that goes dark (1 is all of it). Without it, everything is lit. */
  light?: readonly [near: number, dark: number];
}
interface Plan {
  /** The name that saves and the map use for it. */
  id: string;
  name: string;
  /** What it is, for people who hear the screen instead of seeing it. */
  about: string;
  tune: TuneId;
  start: { x: number; y: number; climbing?: boolean };
  /** Where you wake up. */
  wake: Door;
  layers: Layer[];
  /** "#" is solid, "-" a ledge you can jump up through, "=" a step of the stair in the council hall, "H" a ladder, "%" solid but covered by a figure, "S" a slab that opens onto a ladder. Scenery is listed in src/art/below.ts. */
  rows: string[];
  marks: Record<string, BelowMark>;
}
export interface Placed extends BelowMark { ch: string; x: number; y: number }

export class Level {
  readonly plan: Plan;
  /** Where each mark stands, in squares. */
  readonly placed: Placed[];
  /** Everything that gives light by itself: torches, and marks that glow. In pixels. */
  readonly lights: { x: number; y: number; reach: number }[];
  /** Whether the slab in the floor has been opened. It's shut again every time you begin. */
  open = false;

  constructor(plan: Plan) {
    this.plan = plan;
    this.placed = plan.rows.flatMap((r, y) => [...r].flatMap((ch, x) => (ch in plan.marks ? [{ ch, x, y, ...plan.marks[ch] }] : [])));
    this.lights = plan.rows.flatMap((r, y) => [...r].flatMap((ch, x) => {
      const reach = ch === 'f' ? 46 : plan.marks[ch]?.glow;
      return reach ? [{ x: x * CELL + CELL / 2, y: y * CELL + CELL / 2, reach }] : [];
    }));
  }
  get id() { return this.plan.id; }
  get rows() { return this.plan.rows; }
  get layers() { return this.plan.layers; }
  private charAt(x: number, y: number) { return this.rows[y]?.[x] ?? '#'; }
  markAt(x: number, y: number): BelowMark | undefined { return this.plan.marks[this.charAt(x, y)]; }
  layerAt(y: number) { return this.layers.filter((l) => y >= l.from).at(-1)!; }
  /** What is solid and what isn't. Can be handed on by itself. */
  readonly cellAt = (x: number, y: number): Cell => {
    const ch = this.charAt(x, y);
    if (ch === '#' || ch === '%') return 'solid';
    if (ch === 'S') return this.open ? 'ladder' : 'solid';
    if (ch === '-' || ch === '=') return 'ledge';
    return ch === 'H' || this.plan.marks[ch]?.ladder ? 'ladder' : 'air';
  };
}
