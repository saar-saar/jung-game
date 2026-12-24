/** Everything you hear while playing: which piece, which surroundings, how loud, and when to be quiet. */
import type { Settings } from '../engine/settings.ts';
import type { TuneId } from './music.ts';
import { Synth, type Air, type Effect, type Ground } from './synth.ts';

export interface Scene { tune: TuneId; air: readonly Air[]; /** How many half steps lower than written. */ lower?: number }
/** What each of the three volumes comes to when it is fully open. */
export const FULL = { music: 1.25, air: 1.8, small: 2 };
export const level = (volume: number) => (volume / 10) ** 2;

const AHEAD = 1.2; // seconds written in advance, so that a busy moment doesn't make a hole
const FADE = 1.4;

interface Playing { scene: Scene; room: AudioNode; out: GainNode; bar: number; next: number }

export class Sound {
  private readonly settings: Settings;
  private ctx: AudioContext | null = null;
  private synth!: Synth;
  private music!: GainNode;
  private air!: GainNode;
  private small!: GainNode;
  private now: Playing | null = null;
  private around: { out: GainNode; air: readonly Air[]; going: AudioScheduledSourceNode[]; next: number; second: number } | null = null;
  private scene: Scene | null = null;
  private quiet = 1;
  /** Where each piece was left, so that coming back doesn't always begin at the beginning. */
  private readonly left = new Map<TuneId, number>();
  private leftFoot = false;

  constructor(settings: Settings) { this.settings = settings; }

  /** Browsers only allow sound after a click or a key. Call this from one. */
  begin() {
    if (!this.ctx) {
      if (!this.settings.sound || typeof AudioContext === 'undefined') return;
      this.ctx = new AudioContext();
      this.synth = new Synth(this.ctx);
      const all = this.synth.limiter(this.ctx.destination);
      this.music = this.synth.gain(0, all);
      this.air = this.synth.gain(0, all);
      this.small = this.synth.gain(0, all);
      this.volumes();
      setInterval(() => this.write(), 200);
      document.addEventListener('visibilitychange', () => this.volumes());
      if (this.scene) this.enter(this.scene);
    } else if (this.audible && this.ctx.state !== 'running') void this.ctx.resume();
  }
  private get audible() { return this.settings.sound && !document.hidden; }
  private get at() { return this.ctx!.currentTime; }

  /** Takes over changed settings. Switched off, nothing is computed any more. */
  volumes() {
    if (!this.ctx) return this.begin();
    void (this.audible ? this.ctx.resume() : this.ctx.suspend());
    const { music, air, small } = this.settings;
    this.music.gain.setTargetAtTime(level(music) * FULL.music * this.quiet, this.at, 0.25);
    this.air.gain.setTargetAtTime(level(air) * FULL.air * this.quiet, this.at, 0.25);
    this.small.gain.setTargetAtTime(level(small) * FULL.small, this.at, 0.02);
  }
  /** 1 while walking, less while reading, 0 when something is being measured. */
  hush(quiet: number) { this.quiet = quiet; this.volumes(); }

  /** Goes over to another place. The same piece simply plays on. */
  enter(scene: Scene) {
    this.scene = scene;
    if (!this.ctx) return;
    const old = this.now;
    if (old?.scene.tune !== scene.tune || (old.scene.lower ?? 0) !== (scene.lower ?? 0)) {
      if (old) {
        this.left.set(old.scene.tune, Math.ceil(old.bar / 8) * 8);
        this.fadeOut(old.out);
      }
      const out = this.synth.gain(1, this.music);
      this.now = { scene, out, room: this.synth.room(scene.tune, out), bar: this.left.get(scene.tune) ?? 0, next: this.at + FADE };
    }
    if (this.around?.air.join() !== scene.air.join()) {
      if (this.around) this.fadeOut(this.around.out, this.around.going);
      const out = this.synth.gain(0, this.air);
      out.gain.setValueAtTime(0, this.at);
      out.gain.linearRampToValueAtTime(1, this.at + FADE);
      const going = scene.air.flatMap((a) => this.synth.startAir(a, out, this.at));
      this.around = { out, air: scene.air, going, next: this.at + 0.4, second: 0 };
    }
  }
  private fadeOut(out: GainNode, going: AudioScheduledSourceNode[] = []) {
    out.gain.cancelScheduledValues(this.at);
    out.gain.setTargetAtTime(0, this.at, FADE / 4);
    going.forEach((s) => s.stop(this.at + FADE * 2));
    setTimeout(() => out.disconnect(), FADE * 2000);
  }
  /** Writes the next bars and the next second of the surroundings, a little ahead of time. */
  private write() {
    if (!this.audible || this.ctx!.state !== 'running') return;
    const until = this.at + AHEAD;
    const m = this.now;
    if (m) {
      if (m.next < this.at) m.next = this.at + 0.05;
      while (m.next < until) m.next += this.synth.playBar(m.scene.tune, m.bar++, m.next, m.room, m.scene.lower);
    }
    const a = this.around;
    if (a) {
      if (a.next < this.at) a.next = this.at + 0.05;
      for (; a.next < until; a.next++, a.second++) for (const air of a.air) this.synth.chances(air, a.out, a.next, a.second);
    }
  }

  private ready() { return this.ctx?.state === 'running' && this.settings.small > 0; }
  effect(name: Effect) { if (this.ready()) this.synth.effect(name, this.small, this.at); }
  murmur(name: string, line: string) { if (this.ready()) this.synth.murmur(name, line, this.small, this.at); }
  step(ground: Ground) {
    if (this.ready()) this.synth.step(ground, (this.leftFoot = !this.leftFoot), this.small, this.at);
  }
  /** For the scripted playthrough: what is going on, in words. */
  get report() { return `${this.ctx?.state ?? 'off'}:${this.now?.scene.tune ?? ''}:${this.now?.bar ?? 0}:${this.around?.air.join('+') ?? ''}:${this.quiet}`; }
}
