/**
 * The music, as notes only: nothing here makes a sound, so it can be tested.
 * Every piece opens with the same four notes of its own scale (the first, the fifth, the fourth, the second). By the
 * lake it's a walking tune, in the hospital it runs on a clock, below ground it is turned upside down, in
 * the dreamt house it's a minuet from a music box, and in Bollingen it comes back at half speed. In the house of Jung's father, who was
 * a pastor, it's a hymn, which climbs as you do. All of it was written for this game.
 */
export type TuneId = 'ward' | 'path' | 'house' | 'below' | 'dream' | 'tower' | 'hall';
export type Voice = 'lead' | 'second' | 'bass' | 'tick';
export interface Note { /** In beats from the start of the bar. */ at: number; beats: number; midi: number; voice: Voice; /** 0 to 1 */ loud: number }

/** What happens in eight bars: the tune, the tune higher up, turned over, only its accompaniment, or nothing at all. */
type Pass = 'tune' | 'high' | 'turned' | 'alone' | 'rest';
type Figure = 'walk' | 'clock' | 'waltz' | 'minuet' | 'drone' | 'open' | 'hymn';
export interface Tune {
  /** Seconds. */
  beat: number;
  beats: number;
  /** The first note of the scale, as a MIDI number. */
  root: number;
  scale: readonly number[];
  /** Eight bars. "4h 3q r1" is the fifth note of the scale for two beats, the fourth for one, one beat of rest. */
  bars: readonly string[];
  /** The chord under each bar, by the step of the scale it stands on. */
  chords: readonly number[];
  figure: Figure;
  passes: readonly Pass[];
  /** How the lead voice sounds: the part of each wave that is up, or a plain triangle. */
  wave: 0.125 | 0.25 | 0.5 | 'triangle';
  /** Share of each note that is held. */
  hold: number;
  echo: number;
}
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const PHRYGIAN = [0, 1, 3, 5, 7, 8, 10];
const LYDIAN = [0, 2, 4, 6, 7, 9, 11];

export const TUNES: Record<TuneId, Tune> = {
  path: {
    beat: 0.66, beats: 4, root: 67, scale: MAJOR, figure: 'walk', wave: 0.25, hold: 0.85, echo: 0.25,
    bars: ['0q 4h 3q', '1h rh', '0q 4q 5h', '4q 2h rq', '5q 4q 3h', '2q 1q 0h', '1q 3q 1h', '0w'],
    chords: [0, 4, 5, 0, 3, 0, 4, 0],
    passes: ['tune', 'alone', 'high', 'rest', 'turned', 'alone', 'tune', 'rest'],
  },
  ward: {
    beat: 0.5, beats: 4, root: 62, scale: DORIAN, figure: 'clock', wave: 0.125, hold: 0.45, echo: 0.12,
    bars: ['0e re 4e re 3e re 1e re', '2q 0q rh', '3e re 5e re 4e re 3e re', '4q 2q rh', '6e re 5e re 4e re 3e re', '5q 3q rh', '4e re 3e re 2e re 1e re', '1q 4h rq'],
    chords: [0, 0, 3, 0, 6, 3, 0, 4],
    passes: ['tune', 'alone', 'turned', 'rest', 'tune', 'rest', 'alone', 'high', 'rest'],
  },
  house: {
    beat: 0.56, beats: 3, root: 69, scale: MINOR, figure: 'waltz', wave: 0.5, hold: 0.9, echo: 0.2,
    bars: ['0q 4q 3q', '1d', '0q 5q 4q', '2d', '3q 5q 4q', '2q 1q 0q', '1q 6q 4q', '0d'],
    chords: [0, 6, 5, 2, 3, 0, 4, 0],
    passes: ['tune', 'alone', 'tune', 'rest', 'high', 'alone', 'turned', 'rest'],
  },
  below: {
    beat: 0.95, beats: 4, root: 64, scale: PHRYGIAN, figure: 'drone', wave: 'triangle', hold: 1, echo: 0.5,
    bars: ['0h -4h', '-3w', '-1h 1h', 'rw', '2h 1h', '0w', '-1h -3h', 'rw'],
    chords: [3, 0, 6, 0, 0, 5, 4, 0],
    passes: ['alone', 'tune', 'alone', 'rest', 'turned', 'alone'],
  },
  dream: {
    beat: 0.46, beats: 3, root: 72, scale: MAJOR, figure: 'minuet', wave: 0.125, hold: 0.5, echo: 0.4,
    bars: ['0q 4e 3e 1q', '2h 0q', '5q 4e 3e 2q', '3h rq', '4q 5e 6e 7q', '7h 4q', '1q 3e 2e 1q', '0d'],
    chords: [0, 0, 3, 1, 4, 0, 4, 0],
    passes: ['tune', 'alone', 'high', 'rest', 'turned', 'alone', 'tune', 'rest'],
  },
  tower: {
    beat: 0.8, beats: 4, root: 65, scale: LYDIAN, figure: 'open', wave: 'triangle', hold: 0.95, echo: 0.35,
    bars: ['0h 4h', '3h 1h', '0h 5h', '4w', '6h 4h', '5h 3h', '4q 2q 1h', '0w'],
    chords: [0, 1, 5, 0, 2, 1, 4, 0],
    passes: ['tune', 'alone', 'rest', 'high', 'alone', 'turned', 'rest'],
  },
  hall: {
    beat: 0.74, beats: 4, root: 69, scale: MAJOR, figure: 'hymn', wave: 0.5, hold: 0.95, echo: 0.3,
    bars: ['0h 4q 3q', '1d rq', '2q 3q 4h', '5d rq', '7q 6q 5h', '4q 3q 2h', '1q 2q 1h', '0d rq'],
    chords: [0, 4, 0, 3, 5, 0, 4, 0],
    passes: ['tune', 'alone', 'rest', 'tune', 'turned', 'alone', 'rest'],
  },
};

const LENGTH: Record<string, number> = { e: 0.5, q: 1, h: 2, d: 3, w: 4 };
/** Reads one written bar into steps of the scale. */
export function read(bar: string): { at: number; beats: number; step: number | null }[] {
  let at = 0;
  return bar.split(' ').map((word) => {
    const m = /^(r|-?\d)([eqhdw])$/.exec(word);
    if (!m) throw new Error(`cannot read "${word}"`);
    const note = { at, beats: LENGTH[m[2]], step: m[1] === 'r' ? null : Number(m[1]) };
    at += note.beats;
    return note;
  });
}
const mod = (a: number, n: number) => ((a % n) + n) % n;
export const pitch = (t: Tune, step: number) => t.root + 12 * Math.floor(step / 7) + t.scale[mod(step, 7)];
/** Whether a step belongs to the three notes of a chord. */
export const inChord = (chord: number, step: number) => [0, 2, 4].includes(mod(step - chord, 7));
/** The nearest note of the chord, downwards if two are equally near. */
const settle = (chord: number, step: number) => [0, -1, 1].map((d) => step + d).find((s) => inChord(chord, s))!;
/** Beats that carry weight, where a note has to agree with its chord. */
export const heavy = (t: Tune, at: number) => at === 0 || (t.beats === 4 && at === 2);

/** One bar, counted from when the piece began. The same number always gives the same bar. */
export function bar(id: TuneId, n: number): Note[] {
  const t = TUNES[id];
  const pass = t.passes[Math.floor(n / 8) % t.passes.length];
  if (pass === 'rest') return [];
  const i = n % 8;
  const chord = t.chords[i];
  return [...(pass === 'alone' ? [] : melody(t, pass, i, chord)), ...under(t, i, chord, pass === 'alone')];
}

function melody(t: Tune, pass: Pass, i: number, chord: number): Note[] {
  return read(t.bars[i]).flatMap(({ at, beats, step }): Note[] => {
    if (step === null) return [];
    // Turned over, the tune falls where it rose. On the heavy beats it's moved to the nearest note that fits.
    let s = pass === 'turned' ? 2 - step : step;
    if (heavy(t, at)) s = settle(chord, s);
    const loud = heavy(t, at) ? 0.8 : 0.62;
    const note: Note = { at, beats: beats * t.hold, midi: pitch(t, s) + (pass === 'high' ? 12 : 0), voice: 'lead', loud: pass === 'high' ? loud * 0.6 : loud };
    return [note];
  });
}

/** The accompaniment. Alone, it carries a little more. */
function under(t: Tune, i: number, chord: number, alone: boolean): Note[] {
  const low = (s: number, down = 12) => pitch(t, s) - down;
  const n = (at: number, beats: number, midi: number, voice: Voice, loud: number): Note => ({ at, beats, midi, voice, loud: alone && voice !== 'tick' ? loud * 1.15 : loud });
  switch (t.figure) {
    case 'walk':
      return [n(0, 1.8, low(chord, 24), 'bass', 0.7), n(2, 1.8, low(chord + (i % 2 ? 2 : 4), 24), 'bass', 0.55),
        ...[0, 2, 4, 2].map((s, k) => n(k + 0.5, 0.4, low(chord + s), 'second', 0.3))];
    case 'clock':
      return [...[0, 1, 2, 3].map((k) => n(k, 0.1, k % 2 ? 72 : 76, 'tick', k ? 0.3 : 0.42)),
        n(0, 0.5, low(chord, 24), 'bass', 0.65), n(2, 0.5, low(chord + 4, 24), 'bass', 0.5), ...(i % 2 ? [n(2.5, 0.25, low(chord + 2), 'second', 0.28), n(3.5, 0.25, low(chord + 4), 'second', 0.24)] : [])];
    case 'waltz':
      return [n(0, 1.4, low(chord, 24), 'bass', 0.7), ...[1, 2].flatMap((k) => [n(k, 0.45, low(chord + 2), 'second', 0.24), n(k, 0.45, low(chord + 4), 'second', 0.24)])];
    case 'minuet':
      return [n(0, 0.8, low(chord, 24), 'bass', 0.6), ...[2, 4].map((s, k) => n(k + 1, 0.4, low(chord + s), 'second', 0.28)), ...(alone ? [n(2.5, 0.3, low(chord + 7), 'second', 0.24)] : [])];
    case 'drone':
      return i % 2 ? [] : [n(0, 7.5, low(chord, 24), 'bass', 0.6), n(1, 5, low(chord + 4, 24), 'second', 0.22)];
    case 'hymn':
      return [0, 2].flatMap((at) => [n(at, 1.9, low(chord + (at && i % 2 === 0 ? 2 : 0), 24), 'bass', 0.55), n(at, 1.85, low(chord + 2), 'second', 0.22), n(at, 1.85, low(chord + 4), 'second', 0.22)]);
    case 'open':
      return [n(0, 3.8, low(chord, 24), 'bass', 0.6), n(0, 3.6, low(chord + 4, 24), 'second', 0.2), ...(alone ? [n(2, 1.8, low(chord + 7 + (i % 4 === 1 ? 2 : 0)), 'second', 0.26)] : [])];
  }
}
export const barSeconds = (id: TuneId) => TUNES[id].beat * TUNES[id].beats;
