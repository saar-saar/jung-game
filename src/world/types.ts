import type { Facing, Look } from '../art/people.ts';
import type { Palette } from '../art/pixels.ts';
import type { How } from '../modes/going.ts';
import type { TuneId } from '../sound/music.ts';
import type { Air } from '../sound/synth.ts';

export type Thing =
  /** Opens a sourced entry from /content. */
  | { kind: 'entry'; id: string }
  /** A plain remark by the narrator. Atmosphere and questions only, never a fact about Jung. Stand still before one with "doze" and you fall asleep, into that level. */
  | { kind: 'say'; lines: string[]; doze?: string }
  /** Fictional and unnamed. They may talk freely but make no factual claims (docs/SOURCING.md, rule 4). */
  | { kind: 'person'; name: string; look: Look; facing: Facing; lines: string[] }
  /** Leads to the matching mark on another map, in any place; you arrive one step beyond it. */
  | { kind: 'door'; map: string; mark: string; facing: Facing }
  /** Leads into a level seen from the side (src/world/levels.ts). */
  | { kind: 'descent'; to: string; how: How }
  /** A board with Jung's life on it, year by year. */
  | { kind: 'life' };
/** Things you can stop and look at, as opposed to ways through. */
export type Sight = Extract<Thing, { kind: 'entry' | 'say' | 'person' }>;
export const isSight = (t: Thing | undefined): t is Sight => t?.kind === 'entry' || t?.kind === 'say' || t?.kind === 'person';
/** Whatever else can be in front of you: a board, or something chance has put there (src/strays.ts). */
export type Ahead = Exclude<Thing, { kind: 'door' | 'descent' }> | { kind: 'stray'; id: string };
export const isWay = (t: Thing | undefined) => t?.kind === 'door' || t?.kind === 'descent';

/** The level this leads into, if it leads into one at all. */
export const intoLevel = (t: Thing | undefined) => (t?.kind === 'descent' ? t.to : t?.kind === 'say' ? t.doze : undefined);

export interface Mark { tile: string; thing: Thing; /** The tiles around it that are part of the same thing, if it's bigger than one square. */ over?: string }
export interface WorldMap {
  id: string;
  /** Shown briefly on arrival. */
  name: string;
  /** Out in the open, where chance may leave something on the path. */
  outside?: true;
  /** What you hear here when nothing is playing. */
  air?: readonly Air[];
  rows: string[];
  /** Characters in "rows" that are not tiles: what stands there, and on which tile. */
  marks: Record<string, Mark>;
}
export interface Place {
  id: string;
  name: string;
  palette: Palette;
  tune: TuneId;
  maps: WorldMap[];
  start: { map: string; x: number; y: number; facing: Facing };
  /** The square the title screen looks at when you were last outdoors here. */
  front?: { map: string; at: [number, number] };
}
