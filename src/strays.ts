/**
 * Things that chance puts on your path in the waking world. Nothing here looks at what you have read before it draws,
 * and nothing may: the whole point is that whatever fits, fits by accident. The lines don't hint at any page either. The panel that adds it all up is src/ui/finds.ts.
 */

export interface Stray {
  id: string;
  /** With its article, as in "just a key". */
  name: string;
  line: string;
  /** The words that count as having come across it before, on a page or in a conversation. */
  words: RegExp;
}
const words = (list: string) => new RegExp(`\\b(${list})\\b`, 'i');

export const STRAYS: readonly Stray[] = [
  { id: 'beetle', name: 'a beetle', line: 'A black beetle on its back, waving its legs.', words: words('beetles?|scarabs?|chafers?|insects?') },
  { id: 'key', name: 'a key', line: 'A small key, a little rusty. It’s too small for a door.', words: words('keys?|master-key') },
  { id: 'fish', name: 'a fish', line: 'A fish, dry and stiff, a long way from the water.', words: words('fish|fishes') },
  { id: 'bone', name: 'a bone', line: 'A bone, clean and white. Some dog has been called away from it.', words: words('bones?|skulls?') },
  { id: 'snake', name: 'a snakeskin', line: 'The skin of a snake, all in one piece. The snake has gone on without it.', words: words('snakes?|serpents?') },
  { id: 'watch', name: 'a watch', line: 'A pocket watch. It’s going, but it tells some other time.', words: words('watch|clocks?|stopwatch|uhr') },
  { id: 'mask', name: 'a mask', line: 'A paper mask, the kind for children. The elastic has snapped.', words: words('masks?') },
  { id: 'boat', name: 'a toy boat', line: 'A toy boat with a mast and no sail.', words: words('boats?') },
  { id: 'knife', name: 'a knife', line: 'A pocket knife, open, with a chip in the edge.', words: words('kni(fe|ves)|blade') },
  { id: 'mirror', name: 'a mirror', line: 'Half a hand mirror, face up. It has sky in it, until you bend down.', words: words('mirrors?|looking-glass') },
  { id: 'ring', name: 'a ring', line: 'A brass ring, too big for a finger and too small for a bull.', words: words('rings?') },
  { id: 'shoe', name: 'a shoe', line: 'One shoe, laced up. You look round for the other.', words: words('shoes?|shoemaker') },
];
export const strayById = (id: string) => STRAYS.find((s) => s.id === id);

/** What the visitor made of one. */
export interface Find {
  id: string;
  /** The map it lay on. */
  map: string;
  /** Whether they said it meant something. */
  sign: boolean;
  /** Where they had last come across the same thing, by key, if they had. */
  met?: string;
  /** How many of the twelve would have fitted something at that moment. */
  fits: number;
}

/** A number from 0 up to 1, from the browser's own source of randomness. */
export const roll = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;

/** Heads or tails, then which one, then where. Null when it came up tails, or when there is nowhere to put it. */
export function toss(squares: readonly (readonly [number, number])[], dice: () => number = roll) {
  if (dice() >= 0.5 || !squares.length) return null;
  const pick = <T>(list: readonly T[]) => list[Math.floor(dice() * list.length)];
  const { id } = pick(STRAYS);
  const [x, y] = pick(squares);
  return { id, x, y };
}

/** Everything already read or heard, the latest first. */
export type Heard = readonly { key: string; text: string }[];
export const metBefore = (stray: Stray, heard: Heard) => heard.find((h) => stray.words.test(h.text))?.key;
export const fitting = (heard: Heard) => STRAYS.filter((s) => metBefore(s, heard) !== undefined);

/** How many of these finds chance alone would have made fit, going by how much had been read each time. */
export const expected = (finds: readonly Find[]) => finds.reduce((n, f) => n + f.fits / STRAYS.length, 0);
