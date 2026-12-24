import { describe, expect, it } from 'vitest';
import { bar, heavy, inChord, pitch, read, TUNES, type TuneId } from '../src/sound/music.ts';

const ids = Object.keys(TUNES) as TuneId[];
const steps = (id: TuneId) => TUNES[id].bars.flatMap((b) => read(b).flatMap((n) => (n.step === null ? [] : [n.step])));

describe('the music', () => {
  it('fills every written bar exactly', () => {
    for (const id of ids) {
      expect(TUNES[id].bars).toHaveLength(8);
      expect(TUNES[id].chords).toHaveLength(8);
      for (const b of TUNES[id].bars) expect(read(b).reduce((s, n) => s + n.beats, 0), `${id}: ${b}`).toBe(TUNES[id].beats);
    }
  });
  it('opens every piece with the same four notes, upside down below ground', () => {
    for (const id of ids) expect(steps(id).slice(0, 4), id).toEqual(id === 'below' ? [0, -4, -3, -1] : [0, 4, 3, 1]);
  });
  it('writes tunes that agree with their chords on the heavy beats', () => {
    for (const id of ids) TUNES[id].bars.forEach((b, i) => read(b).forEach((n) => {
      if (n.step !== null && n.at === 0) expect(inChord(TUNES[id].chords[i], n.step), `${id}, bar ${i + 1}`).toBe(true);
    }));
  });
  it('keeps every note in its scale and within hearing, in every pass', () => {
    for (const id of ids) {
      const t = TUNES[id];
      const allowed = new Set(t.scale.map((s) => (t.root + s) % 12));
      for (let n = 0; n < t.passes.length * 8; n++) for (const note of bar(id, n)) {
        if (note.voice === 'tick') continue;
        expect(allowed.has(note.midi % 12), `${id}, bar ${n}`).toBe(true);
        expect(note.midi).toBeGreaterThanOrEqual(28);
        expect(note.midi).toBeLessThanOrEqual(96);
        expect(note.loud).toBeGreaterThan(0);
        expect(note.loud).toBeLessThanOrEqual(1);
        expect(note.at).toBeLessThan(t.beats);
      }
    }
  });
  it('is silent for a good part of the time, and always comes back', () => {
    for (const id of ids) {
      const t = TUNES[id];
      const quiet = t.passes.filter((p) => p === 'rest' || p === 'alone').length / t.passes.length;
      expect(quiet, id).toBeGreaterThanOrEqual(0.4);
      expect(bar(id, 0)).toEqual(bar(id, t.passes.length * 8));
    }
  });
  it('settles the heavy beats of a tune that is turned over', () => {
    for (const id of ids) {
      const t = TUNES[id];
      const p = t.passes.indexOf('turned');
      for (let i = 0; i < 8; i++) for (const n of bar(id, p * 8 + i).filter((x) => x.voice === 'lead' && heavy(t, x.at))) {
        const chord = [0, 2, 4].map((s) => (pitch(t, t.chords[i] + s) % 12));
        expect(chord, `${id}, bar ${i + 1}`).toContain(n.midi % 12);
      }
    }
  });
});
