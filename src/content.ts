import type { Entry, Life, Source, Sources } from './content-types.ts';
import bollingen from '../content/entries/bollingen.json';
import burgholzli from '../content/entries/burgholzli.json';
import dream from '../content/entries/dream.json';
import hall from '../content/entries/hall.json';
import kusnacht from '../content/entries/kusnacht.json';
import shore from '../content/entries/shore.json';
import lifeStory from '../content/life.json';
import sourceList from '../content/sources.json';

export const sources = sourceList as Sources;
export const entries = new Map(([...burgholzli, ...shore, ...kusnacht, ...bollingen, ...dream, ...hall] as Entry[]).map((e) => [e.id, e]));
export const life = lifeStory as Life;
export const source = (id: string): Source => sources[id];
