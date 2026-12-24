import { bollingen } from './bollingen.ts';
import { burgholzli } from './burgholzli.ts';
import { kusnacht } from './kusnacht.ts';
import { shore } from './shore.ts';
import type { Place } from './types.ts';

/** Every place in the waking world. New visitors start in the first. Map ids are unique across places. */
export const PLACES: readonly Place[] = [burgholzli, shore, kusnacht, bollingen];
