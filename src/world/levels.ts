import { descent } from './descent.ts';
import { dream } from './dream.ts';
import { hall } from './hall.ts';
import type { Level } from './level.ts';

/** Everything seen from the side. */
export const LEVELS: Level[] = [descent, dream, hall];
export const levelById = (id: string | undefined) => LEVELS.find((l) => l.id === id);
