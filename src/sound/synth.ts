/**
 * The instrument: a few plain waves and some noise, in the manner of a Game Boy. It works on any audio context, so the
 * game can play through it and scripts/listen.ts can render it to a file.
 */
import { bar, barSeconds, TUNES, type Note, type TuneId } from './music.ts';

/** What you hear of a place when nothing is playing. */
export type Air = 'water' | 'birds' | 'fire' | 'clock' | 'cave';
export type Ground = 'grass' | 'path' | 'wood' | 'stone' | 'rug';
export type Effect = 'door' | 'gate' | 'stairs' | 'boat' | 'open' | 'close' | 'jump' | 'land' | 'rung' | 'down' | 'wake';

const hertz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export class Synth {
  private readonly ctx: BaseAudioContext;
  private readonly waves = new Map<number, PeriodicWave>();
  private readonly hiss: AudioBuffer;
  private readonly rumble: AudioBuffer;
  private readonly random: () => number;

  constructor(ctx: BaseAudioContext, random: () => number = Math.random) {
    this.ctx = ctx;
    this.random = random;
    this.hiss = this.noise(() => random() * 2 - 1);
    let last = 0;
    this.rumble = this.noise(() => { last = last * 0.985 + (random() * 2 - 1) * 0.13; return last; });
  }
  /** Three seconds, with the end faded into the beginning so that it can go round without a click. */
  private noise(next: () => number) {
    const rate = this.ctx.sampleRate;
    const [length, seam] = [rate * 3, Math.floor(rate / 4)];
    const raw = Float32Array.from({ length: length + seam }, next);
    const buffer = this.ctx.createBuffer(1, length, rate);
    const out = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const k = i / seam;
      out[i] = k < 1 ? raw[i] * Math.sqrt(k) + raw[length + i] * Math.sqrt(1 - k) : raw[i];
    }
    return buffer;
  }
  /** A wave that is up for part of the time and down for the rest, from its overtones, so that it doesn't whistle. */
  private pulse(duty: number) {
    let w = this.waves.get(duty);
    if (!w) {
      const n = 28;
      const real = new Float32Array(n);
      for (let k = 1; k < n; k++) real[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
      this.waves.set(duty, (w = this.ctx.createPeriodicWave(real, new Float32Array(n), { disableNormalization: true })));
    }
    return w;
  }
  gain(value: number, to: AudioNode) {
    const g = this.ctx.createGain();
    g.gain.value = value;
    g.connect(to);
    return g;
  }
  /** Leaves everything of ordinary loudness alone and rounds off what would go over the top. */
  limiter(to: AudioNode) {
    const s = this.ctx.createWaveShaper();
    const n = 2049;
    s.curve = Float32Array.from({ length: n }, (_, i) => {
      const x = ((i / (n - 1)) * 2 - 1) * 4;
      const a = Math.abs(x);
      return a <= 0.5 ? x : Math.sign(x) * (0.5 + 0.45 * Math.tanh((a - 0.5) / 0.45));
    });
    s.connect(to);
    return this.gain(0.25, s);
  }
  private filter(type: BiquadFilterType, frequency: number, q: number, to: AudioNode) {
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = q;
    f.connect(to);
    return f;
  }

  /** One tone. "wave" is a duty or the name of a plain wave; "bend" is where the pitch goes, in half steps. */
  tone(to: AudioNode, when: number, seconds: number, midi: number, loud: number, wave: number | OscillatorType, { bend = 0, attack = 0.008, fall = 0.35, release = 0.06 } = {}) {
    const { ctx } = this;
    const o = ctx.createOscillator();
    if (typeof wave === 'number') o.setPeriodicWave(this.pulse(wave)); else o.type = wave;
    o.frequency.setValueAtTime(hertz(midi), when);
    if (bend) o.frequency.exponentialRampToValueAtTime(hertz(midi + bend), when + seconds);
    if (seconds > 0.9 && !bend) { // a slow note begins to waver, a little
      const v = ctx.createOscillator();
      v.frequency.value = 4.6;
      const depth = ctx.createGain();
      depth.gain.setValueAtTime(0, when + 0.35);
      depth.gain.linearRampToValueAtTime(7, when + 1);
      v.connect(depth).connect(o.detune);
      v.start(when);
      v.stop(when + seconds + release);
    }
    const g = ctx.createGain();
    const steady = loud * (1 - fall);
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(loud, when + attack);
    g.gain.linearRampToValueAtTime(steady, when + Math.max(attack + 0.001, Math.min(seconds, 0.5)));
    g.gain.setValueAtTime(steady, when + Math.max(attack + 0.002, seconds));
    g.gain.linearRampToValueAtTime(0, when + Math.max(attack + 0.002, seconds) + release);
    o.connect(g).connect(to);
    o.start(when);
    o.stop(when + Math.max(attack + 0.002, seconds) + release + 0.01);
  }
  /** One burst of noise through a filter. "to" and "end" are where the filter starts and ends. */
  burst(out: AudioNode, when: number, seconds: number, loud: number, start: number, end = start, q = 0.8, attack = 0.003) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.hiss;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(start, when);
    f.frequency.exponentialRampToValueAtTime(end, when + seconds);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(loud, when + attack);
    g.gain.exponentialRampToValueAtTime(loud / 300, when + Math.max(seconds, attack + 0.01));
    s.connect(f).connect(g).connect(out);
    s.start(when, this.random() * 2.5);
    s.stop(when + Math.max(seconds, attack + 0.01) + 0.02);
  }

  /* ---- music ---- */
  /** A place for one piece to sound in: a soft filter and its own echo. Returns where to send the notes. */
  room(id: TuneId, to: AudioNode) {
    const t = TUNES[id];
    const soft = this.filter('lowpass', id === 'below' ? 1500 : id === 'ward' ? 2600 : 3000, 0.3, to);
    const input = this.gain({ path: 1, ward: 1.6, house: 1.15, below: 0.75, dream: 1.3, tower: 0.75, hall: 0.9 }[id], soft);
    const echo = this.ctx.createDelay(3);
    echo.delayTime.value = t.beat * (t.beats === 3 ? 1 : 1.5);
    const back = this.gain(0.35, echo);
    input.connect(this.gain(t.echo, echo));
    echo.connect(back);
    echo.connect(soft);
    return input;
  }
  /** Plays one bar of a piece. Returns how long it takes. */
  playBar(id: TuneId, n: number, when: number, room: AudioNode, lower = 0) {
    for (const note of bar(id, n)) this.note(id, note, when, room, lower);
    return barSeconds(id);
  }
  private note(id: TuneId, n: Note, when: number, room: AudioNode, lower: number) {
    const t = TUNES[id];
    const at = when + n.at * t.beat;
    const long = n.beats * t.beat;
    const midi = n.midi - (n.voice === 'tick' ? 0 : lower);
    const slow = id === 'below' || id === 'tower' || id === 'hall';
    if (n.voice === 'tick') this.burst(room, at, 0.035, n.loud * 1.1, midi * 30, midi * 26, 4);
    else if (n.voice === 'bass') this.tone(room, at, long, midi, n.loud * (slow ? 0.24 : 0.2), 'triangle', { attack: slow ? 0.09 : 0.012, fall: slow ? 0.25 : 0.5, release: slow ? 0.5 : 0.1 });
    else if (n.voice === 'second') this.tone(room, at, long, midi, n.loud * 0.2, slow ? 'triangle' : 0.125, { attack: slow ? 0.2 : 0.01, fall: 0.5, release: slow ? 0.6 : 0.1 });
    else this.tone(room, at, long, midi, n.loud * (t.wave === 'triangle' ? 0.26 : t.wave === 0.5 ? 0.13 : 0.17), t.wave, { attack: slow ? 0.05 : 0.012, fall: 0.45, release: slow ? 0.4 : 0.09 });
  }

  /* ---- surroundings ---- */
  /** The part that goes on all the time, and that has to be stopped. The rest comes from "chances". */
  startAir(air: Air, to: AudioNode, when: number): AudioScheduledSourceNode[] {
    if (air === 'birds' || air === 'clock') return [];
    const s = this.ctx.createBufferSource();
    s.buffer = this.rumble;
    s.loop = true;
    const going: AudioScheduledSourceNode[] = [s];
    const swell = (depth: number, period: number, target: AudioParam) => {
      const o = this.ctx.createOscillator();
      o.frequency.value = 1 / period;
      o.connect(this.param(depth, target));
      o.start(when);
      going.push(o);
    };
    if (air === 'water') { // two slow swells that never quite meet
      const g = this.gain(0.2, to);
      s.connect(this.filter('bandpass', 520, 0.5, g));
      swell(0.1, 6.7, g.gain);
      swell(0.06, 10.9, g.gain);
    } else if (air === 'fire') s.connect(this.filter('lowpass', 240, 0.5, this.gain(0.16, to)));
    else {
      const f = this.filter('bandpass', 210, 1.4, this.gain(0.2, to));
      s.connect(f);
      swell(70, 17, f.frequency);
    }
    s.start(when);
    return going;
  }
  private param(depth: number, target: AudioParam) {
    const g = this.ctx.createGain();
    g.gain.value = depth;
    g.connect(target);
    return g;
  }
  /** The things that happen now and then, for one second at a time. "second" counts seconds since you came. */
  chances(air: Air, to: AudioNode, when: number, second: number) {
    const r = this.random;
    if (air === 'clock') this.burst(to, when, 0.04, 0.5, second % 2 ? 1500 : 1900, 1200, 4);
    if (air === 'fire') for (let i = Math.floor(r() * 5); i > 0; i--) this.burst(to, when + r(), 0.012 + r() * 0.03, 0.05 + r() ** 3 * 0.3, 900 + r() * 2600, 500, 2.5, 0.001);
    if (air === 'water' && r() < 0.16) this.burst(to, when + r(), 0.35 + r() * 0.4, 0.05, 900, 420, 1.2, 0.12);
    if (air === 'birds' && r() < 0.11) {
      const [base, kind, n] = [86 + Math.floor(r() * 9), r() < 0.5 ? 3 : -4, 2 + Math.floor(r() * 4)];
      const start = when + r() * 0.5;
      for (let i = 0; i < n; i++) this.tone(to, start + i * 0.13, 0.06, base + (i % 2 ? 2 : 0), 0.07 + r() * 0.04, 'sine', { bend: kind, attack: 0.012, release: 0.03 });
    }
    if (air === 'cave' && r() < 0.2) {
      const [at, midi] = [when + r(), 76 + Math.floor(r() * 12)];
      for (const [i, loud] of [0.075, 0.028, 0.011].entries()) this.tone(to, at + i * 0.31, 0.04, midi, loud, 'sine', { bend: 7, attack: 0.002, release: 0.09 });
    }
  }

  /* ---- small sounds ---- */
  step(ground: Ground, left: boolean, to: AudioNode, when: number) {
    const k = (left ? 1 : 0.9) * (0.95 + this.random() * 0.1);
    if (ground === 'grass') this.burst(to, when, 0.07, 0.075, 1500 * k, 900, 0.7, 0.012);
    if (ground === 'path') { this.burst(to, when, 0.045, 0.09, 1900 * k, 1100, 1); this.burst(to, when + 0.03, 0.03, 0.04, 2600 * k, 2000, 1); }
    if (ground === 'wood') { this.burst(to, when, 0.03, 0.08, 700 * k, 380, 1.4); this.tone(to, when, 0.03, 45 + (left ? 2 : 0), 0.05, 'triangle', { bend: -5, attack: 0.002, release: 0.04 }); }
    if (ground === 'stone') this.burst(to, when, 0.03, 0.13, 1250 * k, 800, 2.2);
    if (ground === 'rug') this.burst(to, when, 0.06, 0.08, 330 * k, 200, 0.9, 0.01);
  }
  /** Somebody talks: a few murmured notes, always in the same voice for the same name. Remarks without a speaker get one low note. */
  murmur(name: string, line: string, to: AudioNode, when: number) {
    if (!name) return this.tone(to, when, 0.16, 50, 0.11, 'triangle', { bend: -2, attack: 0.02, release: 0.12 });
    const seed = [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const voice = 50 + (seed % 13) + (/child|girl|boy/i.test(name) ? 14 : 0);
    const count = Math.min(6, 2 + Math.floor(line.length / 22));
    for (let i = 0; i < count; i++) {
      const turn = [0, 3, 2, 5, 0, -2, 3, 7][(seed + line.charCodeAt((i * 5) % line.length) + i) % 8];
      this.tone(to, when + i * 0.085, 0.05, voice + (i === count - 1 && line.endsWith('?') ? 7 : turn), 0.055, 0.25, { bend: 1, attack: 0.006, release: 0.025 });
    }
  }
  effect(name: Effect, to: AudioNode, when: number) {
    const notes = (list: number[], gap: number, long: number, loud: number, wave: number | OscillatorType = 0.25) =>
      list.forEach((m, i) => this.tone(to, when + i * gap, long, m, loud, wave, { release: 0.08 }));
    switch (name) {
      case 'door': this.burst(to, when, 0.05, 0.14, 500, 260, 1.5); this.tone(to, when, 0.05, 43, 0.12, 'triangle', { bend: -7, release: 0.05 }); this.burst(to, when + 0.16, 0.04, 0.12, 900, 500, 2); break;
      case 'gate': this.tone(to, when, 0.12, 74, 0.06, 0.125, { bend: 3, attack: 0.03 }); this.burst(to, when + 0.14, 0.04, 0.4, 1300, 700, 3); break;
      case 'stairs': [0, 1, 2, 3].forEach((i) => { this.burst(to, when + i * 0.1, 0.04, 0.13, 620 + i * 90, 380, 1.6); this.tone(to, when + i * 0.1, 0.03, 44 + i * 2, 0.1, 'triangle', { bend: -4, release: 0.03 }); }); break;
      case 'boat': [0, 0.55].forEach((d) => this.burst(to, when + d, 0.5, 0.14, 1100, 380, 0.9, 0.16)); this.tone(to, when + 0.1, 0.22, 52, 0.05, 0.5, { bend: 2, attack: 0.06 }); break;
      case 'open': this.burst(to, when, 0.16, 0.09, 1300, 4200, 0.9, 0.05); notes([69, 76], 0.07, 0.07, 0.05); break;
      case 'close': this.burst(to, when, 0.13, 0.06, 3600, 1200, 0.9, 0.03); notes([76, 69], 0.06, 0.05, 0.035); break;
      case 'jump': this.tone(to, when, 0.13, 57, 0.08, 0.25, { bend: 12, release: 0.04 }); break;
      case 'land': this.burst(to, when, 0.06, 0.28, 420, 200, 1); break;
      case 'rung': this.burst(to, when, 0.03, 0.28, 820, 520, 2); break;
      case 'down': notes([64, 57, 59, 62].map((m) => m - 5), 0.17, 0.2, 0.1, 'triangle'); break;
      case 'wake': notes([57, 64, 62, 59].map((m) => m + 10), 0.11, 0.12, 0.09, 'triangle'); break;
    }
  }
}
