import type { Entry, Source, Sources } from './content-types.ts';
import burgholzli from '../content/entries/burgholzli.json';
import kusnacht from '../content/entries/kusnacht.json';
import sourceList from '../content/sources.json';

export const sources = sourceList as Sources;
export const entries = new Map(([...burgholzli, ...kusnacht] as Entry[]).map((e) => [e.id, e]));
export const source = (id: string): Source => sources[id];
