import { Pixels, type Shade } from './pixels.ts';

export type Facing = 'down' | 'up' | 'left' | 'right';
/** Shades for hair, coat, skin and legs. An apron replaces the front of the coat. */
export interface Look { hair: Shade; coat: Shade; legs: Shade; hat?: boolean; apron?: boolean; beard?: boolean }

export const HEAD = {
  down: ['.....oooooo.....', '....ohhhhhho....', '...ohhhhhhhho...', '...ohhsssshho...', '...ohsossosho...', '...ossssssso....', '....ossssso.....'],
  up: ['.....oooooo.....', '....ohhhhhho....', '...ohhhhhhhho...', '...ohhhhhhhho...', '...ohhhhhhhho...', '...ohhhhhhhho...', '....ohhhhhho....'],
  side: ['.....oooooo.....', '....ohhhhhho....', '...ohhhhhhhho...', '...ohhhhsssso...', '...ohhhssosso...', '....ohhssssso...', '.....osssssso...'],
};
export const BODY = {
  down: ['....oooooooo....', '...occcaaccco...', '..occccaacccco..', '..osoccaaccoso..', '...oocccaccoo...', '....occcccco....'],
  up: ['....oooooooo....', '...occcccccco...', '..occcccccccco..', '..osoccccccoso..', '...oocccccco....', '....occcccco....'],
  side: ['.....oooooo.....', '.....occcco.....', '....ocoocco.....', '....occocco.....', '....occsoco.....', '.....occcco.....'],
};
export const LEGS = {
  stand: ['....olloollo....', '....oooooooo....'],
  stepA: ['....olloooo.....', '....oooo........'],
  stepB: ['.....oooollo....', '........oooo....'],
};

export function person(look: Look, facing: Facing, frame: 0 | 1 | 2): Pixels {
  const view = facing === 'left' || facing === 'right' ? 'side' : facing;
  const p = new Pixels();
  const key: Record<string, Shade> = { o: 0, h: look.hair, c: look.coat, s: 3, l: look.legs, a: look.apron ? 3 : look.coat };
  p.stamp(HEAD[view], key, 0, 1).stamp(BODY[view], key, 0, 8).stamp(LEGS[frame === 0 ? 'stand' : frame === 1 ? 'stepA' : 'stepB'], key, 0, 14);
  if (look.beard && view !== 'up') p.rect(view === 'side' ? 7 : 5, 7, 5, 1, look.hair).rect(view === 'side' ? 8 : 6, 8, 3, 1, look.hair);
  if (look.hat) p.rect(4, 0, 8, 3, 0).rect(5, 1, 6, 1, 1).rect(2, 3, 12, 1, 0);
  return facing === 'left' ? p.mirrored() : p;
}
