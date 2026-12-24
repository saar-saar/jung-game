import { readdirSync, readFileSync } from 'node:fs';
import type { Entry, Life, Sources } from '../src/content-types.ts';

const root = new URL('../content/', import.meta.url);
const read = (p: string) => JSON.parse(readFileSync(new URL(p, root), 'utf8'));

export const sources: Sources = read('sources.json');
export const life: Life = read('life.json');
export const entries: Entry[] = readdirSync(new URL('entries/', root))
  .filter((f) => f.endsWith('.json'))
  .flatMap((f) => read(`entries/${f}`) as Entry[]);
