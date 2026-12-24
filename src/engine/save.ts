/** Kept in this browser only. Nothing is ever sent anywhere. */
import type { Facing } from '../art/people.ts';
import { type Find, strayById } from '../strays.ts';

export interface Save {
  /** Entries read, by id, the latest last. */
  read: string[];
  /** People and remarks met, by map and mark. */
  met: string[];
  /** The levels seen from the side where you have been, by id. */
  down: string[];
  /** What chance put on the path, the latest last. */
  finds: Find[];
  notebook: string;
  at?: { map: string; x: number; y: number; facing: Facing };
}
const KEY = 'seeweg/1';
export const empty = (): Save => ({ read: [], met: [], down: [], finds: [], notebook: '' });
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((s) => typeof s === 'string') : []);
const isFind = (f: Partial<Find> | null) => typeof f === 'object' && !!f && typeof f.id === 'string' && !!strayById(f.id) && typeof f.map === 'string'
  && typeof f.sign === 'boolean' && typeof f.fits === 'number' && ['string', 'undefined'].includes(typeof f.met);
/** False when the browser refuses storage, for example in private windows. The game then runs without saving. */
export let canSave = true;

export function load(): Save {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!raw || typeof raw !== 'object') return empty();
    const facing = ['up', 'down', 'left', 'right'].includes(raw.at?.facing);
    const at = facing && typeof raw.at.map === 'string' && Number.isInteger(raw.at.x) && Number.isInteger(raw.at.y) ? raw.at : undefined;
    return {
      read: strings(raw.read),
      met: strings(raw.met),
      down: raw.down === true ? ['below'] : strings(raw.down), // there used to be only one
      finds: Array.isArray(raw.finds) ? raw.finds.filter(isFind) : [],
      notebook: typeof raw.notebook === 'string' ? raw.notebook : '',
      at,
    };
  } catch {
    return empty();
  }
}
export function store(save: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
    canSave = true;
  } catch {
    canSave = false;
  }
}
