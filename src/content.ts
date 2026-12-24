import type { Entry, Source, Sources } from './content-types.ts';
import bollingen from '../content/entries/bollingen.json';
import burgholzli from '../content/entries/burgholzli.json';
import dream from '../content/entries/dream.json';
import kusnacht from '../content/entries/kusnacht.json';
import sourceList from '../content/sources.json';

export const sources = sourceList as Sources;
export const entries = new Map(([...burgholzli, ...kusnacht, ...bollingen, ...dream] as Entry[]).map((e) => [e.id, e]));
export const source = (id: string): Source => sources[id];
