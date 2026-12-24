/** Kept in this browser only. Nothing is ever sent anywhere. */
import type { Facing } from '../art/people.ts';

export interface Save {
  read: string[];
  notebook: string;
  at?: { map: string; x: number; y: number; facing: Facing };
}
const KEY = 'seeweg/1';
const empty = (): Save => ({ read: [], notebook: '' });
/** False when the browser refuses storage, for example in private windows. The game then runs without saving. */
export let canSave = true;

export function load(): Save {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!raw || typeof raw !== 'object') return empty();
    const facing = ['up', 'down', 'left', 'right'].includes(raw.at?.facing);
    const at = facing && typeof raw.at.map === 'string' && Number.isInteger(raw.at.x) && Number.isInteger(raw.at.y) ? raw.at : undefined;
    return {
      read: Array.isArray(raw.read) ? raw.read.filter((r: unknown) => typeof r === 'string') : [],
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
