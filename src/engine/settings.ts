/** How somebody likes to play. Kept in this browser, apart from the save, so that starting over leaves it alone. */
export const ACTIONS = ['up', 'down', 'left', 'right', 'look', 'jump', 'map', 'notebook'] as const;
export type Action = (typeof ACTIONS)[number];
/** Two places for a key, the second of which may be empty. Keys go by where they are on the keyboard (KeyboardEvent.code). */
export type Keys = Record<Action, [string, string | null]>;
export type Motion = 'device' | 'less' | 'full';
export interface Settings {
  sound: boolean;
  /** 0 to 10. */
  music: number; air: number; small: number;
  /** Which of TEXT_SIZES. */
  text: number;
  motion: Motion;
  keys: Keys;
  /** What is printed on the keys somebody chose, where that differs from an English keyboard. */
  names: Record<string, string>;
}
export const TEXT_SIZES = [1, 1.2, 1.45, 1.75];

export const usualKeys = (): Keys => ({
  up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
  look: ['Space', 'Enter'], jump: ['Space', 'KeyZ'], map: ['KeyM', null], notebook: ['KeyN', null],
});
export const usual = (): Settings => ({ sound: true, music: 6, air: 6, small: 6, text: 0, motion: 'device', keys: usualKeys(), names: {} });

/** Looking and jumping may share a key: it jumps where you can jump, and looks everywhere else. */
const mayShare = (a: Action, b: Action) => (a === 'look' && b === 'jump') || (a === 'jump' && b === 'look');
/** Keys that belong to the browser or to the panels. */
const RESERVED = /^(Escape|Tab|Backspace|Delete|F\d+|Meta.*|Control.*|Alt.*|ContextMenu|CapsLock|PrintScreen|)$/;

/** In a dream, seen from the side, a shared key jumps, so looking needs one of its own as well. */
export const lookBelow = (keys: Keys) => keys.look.find((c) => c && !keys.jump.includes(c));

export type Outcome =
  | { ok: true; keys: Keys; /** The actions that had this key and had to give it up. */ moved: Action[] }
  | { ok: false; why: 'reserved' }
  | { ok: false; why: 'blind' }
  | { ok: false; why: 'only'; action: Action };

/** Puts a key in one of an action's two places. A key that is taken trades places; nothing is ever left without a key. */
export function assign(keys: Keys, action: Action, slot: 0 | 1, code: string): Outcome {
  if (RESERVED.test(code)) return { ok: false, why: 'reserved' };
  const next = structuredClone(keys);
  const old = next[action][slot];
  if (old === code) return { ok: true, keys: next, moved: [] };
  const other = (1 - slot) as 0 | 1;
  if (next[action][other] === code) { // already its other key: turn the two round
    if (!old) return { ok: true, keys: next, moved: [] };
    next[action] = [next[action][1]!, next[action][0]];
    return { ok: true, keys: next, moved: [] };
  }
  next[action][slot] = code;
  const holders = ACTIONS.filter((a) => a !== action && !mayShare(a, action) && next[a].includes(code));
  for (const h of holders) {
    // They get the old key instead, unless somebody else still uses it, for instance to jump.
    const spare = old && !ACTIONS.some((a) => a !== h && !mayShare(a, h) && next[a].includes(old)) ? old : null;
    const [first, second = null] = next[h].map((c) => (c === code ? spare : c)).filter((c) => c !== null);
    if (!first) return { ok: false, why: 'only', action: h };
    next[h] = [first, second];
  }
  if (!lookBelow(next)) return { ok: false, why: 'blind' };
  return { ok: true, keys: next, moved: holders };
}
/** Empties the second place, or moves it up if the first is cleared. */
export function clear(keys: Keys, action: Action, slot: 0 | 1): Outcome {
  const left = keys[action][slot === 0 ? 1 : 0];
  if (!left) return { ok: false, why: 'only', action };
  const next: Keys = { ...structuredClone(keys), [action]: [left, null] };
  return lookBelow(next) ? { ok: true, keys: next, moved: [] } : { ok: false, why: 'blind' };
}
/** What a key does. */
export function actionFor(keys: Keys, code: string, jumps: boolean): Action | undefined {
  if (jumps && keys.jump.includes(code)) return 'jump';
  return ACTIONS.find((a) => a !== 'jump' && keys[a].includes(code));
}

const PLAIN: Record<string, string> = { Space: 'Space', Enter: 'Enter', ArrowUp: 'Arrow up', ArrowDown: 'Arrow down', ArrowLeft: 'Arrow left', ArrowRight: 'Arrow right', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift' };
export function keyName(code: string, names: Record<string, string> = {}) {
  return names[code] ?? PLAIN[code] ?? (/^Key[A-Z]$/.test(code) ? code[3] : /^Digit\d$/.test(code) ? code[5] : code.replace(/([a-z])([A-Z0-9])/g, '$1 $2'));
}
/** "arrow keys", or the four keys by name. The second set may be missing. */
export function walkingKeys({ keys, names }: Pick<Settings, 'keys' | 'names'>, slot: 0 | 1 = 0) {
  const four = [keys.up, keys.left, keys.down, keys.right].map((k) => k[slot]);
  if (!four.every((c) => c !== null)) return null;
  if (four.every((c) => c.startsWith('Arrow'))) return 'arrow keys';
  const [a, b, c, d] = four.map((k) => keyName(k, names));
  return `${a}, ${b}, ${c} and ${d}`;
}
/** Every key for something, "Space or Enter". */
export const keysFor = ({ keys, names }: Pick<Settings, 'keys' | 'names'>, action: Action) => keys[action].filter((c) => c !== null).map((c) => keyName(c, names)).join(' or ');

/** Learns what is printed on the keys, in browsers that can tell. Elsewhere a key gets its name when somebody presses it. */
export async function learnNames(names: Settings['names']) {
  const { keyboard } = navigator as { keyboard?: { getLayoutMap?(): Promise<ReadonlyMap<string, string>> } };
  try {
    for (const [code, printed] of (await keyboard?.getLayoutMap?.()) ?? []) {
      const name = printed.toUpperCase();
      if (name.length !== 1 || !name.trim() || name === keyName(code)) delete names[code]; else names[code] = name;
    }
  } catch { /* not allowed here */ }
}

const KEY = 'seeweg/settings';
const isCode = (v: unknown): v is string => typeof v === 'string' && v.length < 24 && !RESERVED.test(v);
/** Reads what was stored, and falls back to the usual setting for anything that makes no sense. */
export function parse(text: string | null): Settings {
  const s = usual();
  let raw: Record<string, unknown>;
  try { raw = JSON.parse(text ?? '{}'); } catch { return s; }
  if (!raw || typeof raw !== 'object') return s;
  if (typeof raw.sound === 'boolean') s.sound = raw.sound;
  for (const k of ['music', 'air', 'small'] as const) if (Number.isInteger(raw[k]) && (raw[k] as number) >= 0 && (raw[k] as number) <= 10) s[k] = raw[k] as number;
  if (Number.isInteger(raw.text) && TEXT_SIZES[raw.text as number]) s.text = raw.text as number;
  if (raw.motion === 'less' || raw.motion === 'full') s.motion = raw.motion;
  const keys = raw.keys as Partial<Keys> | undefined;
  const whole = keys && ACTIONS.every((a) => Array.isArray(keys[a]) && isCode(keys[a]![0]) && (keys[a]![1] === null || isCode(keys[a]![1])));
  if (whole) {
    const read = Object.fromEntries(ACTIONS.map((a) => [a, [keys[a]![0], keys[a]![1]]])) as Keys;
    if (lookBelow(read)) s.keys = read;
  }
  if (raw.names && typeof raw.names === 'object') for (const [k, v] of Object.entries(raw.names)) if (isCode(k) && typeof v === 'string' && v.length < 24) s.names[k] = v;
  return s;
}
export function loadSettings(): Settings {
  try { return parse(localStorage.getItem(KEY)); } catch { return usual(); }
}
export function storeSettings(s: Settings) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* the game runs without saving */ }
}
