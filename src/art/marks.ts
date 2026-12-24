import type { Grade } from '../content-types.ts';
import { Pixels } from './pixels.ts';

/** The four evidence marks. The same drawings float over objects and head each entry. "o" is ink, "." is paper. */
const SHAPES: Record<Grade | 'life', string[]> = {
  // not a grade: a line with years along it, over the boards about Jung's life
  life: ['.........', '.o..o..o.', '.o..o..o.', '.o..o..o.', 'ooooooooo', '.o..o..o.', '.o..o..o.', '.o..o..o.', '.........'],
  documented: ['.oooooo..', '.o....oo.', '.o.oo.oo.', '.o.....o.', '.o.ooo.o.', '.o.....o.', '.o.ooo.o.', '.o.....o.', '.ooooooo.'],
  account: ['.........', '.ooo.ooo.', '.ooo.ooo.', '.ooo.ooo.', '..oo..oo.', '..oo..oo.', '.oo..oo..', '.........', '.........'],
  disputed: ['oooo.....', 'oooo.oooo', 'oooo.o..o', 'oooo.o..o', 'oooo.o..o', 'oooo.o..o', 'oooo.o..o', 'oooo.oooo', '.....oooo'],
  idea: ['..ooooo..', '.o.....o.', 'o.......o', 'o...o...o', 'o..ooo..o', 'o...o...o', 'o.......o', '.o.....o.', '..ooooo..'],
};
export const MARK_SIZE = 9;

export function gradeMark(grade: Grade | 'life'): Pixels {
  return new Pixels(MARK_SIZE, MARK_SIZE, 3).stamp(SHAPES[grade], { o: 0 });
}

export const GRADES: Record<Grade, { name: string; meaning: string }> = {
  documented: { name: 'Documented', meaning: 'There is a record of this, or research based on records.' },
  account: { name: 'Jung’s own account', meaning: 'He says so. We checked that he said it, not that it happened that way.' },
  disputed: { name: 'Disputed', meaning: 'People who have studied this disagree.' },
  idea: { name: 'Jung’s idea', meaning: 'A theory. Interesting is not the same as established.' },
};
