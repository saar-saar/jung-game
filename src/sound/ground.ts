import type { Effect, Ground } from './synth.ts';

export const GROUND: Record<Ground, string> = { grass: '.,Z@', path: '=IG', wood: '_J1UXβ', stone: ':DO①②③④⑤⑥⑦⑧⑨', rug: 'r' };
/** What a map square sounds like underfoot. */
export const groundOf = (tile: string): Ground => (Object.keys(GROUND) as Ground[]).find((g) => GROUND[g].includes(tile)) ?? 'wood';
/** What going through a door on this square sounds like. */
export const wayOf = (tile: string): Effect => (tile === '∪' ? 'boat' : 'UX'.includes(tile) ? 'stairs' : tile === 'I' ? 'gate' : 'door');
