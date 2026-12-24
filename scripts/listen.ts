/**
 * Renders the music, the surroundings and the small sounds to WAV files in shots/sound/, at the volume the game starts
 * with, and measures them. For judging the sound without walking through the game, and for noticing when something is
 * far too loud, silent or distorted. Whether it is any good is for ears to say.
 */
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { TUNES, type TuneId } from '../src/sound/music.ts';
import type { Air, Effect, Ground } from '../src/sound/synth.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const RATE = 32_000;
const out = new URL('../shots/sound/', import.meta.url);
mkdirSync(out, { recursive: true });

type Job = { name: string; kind: 'tune'; id: TuneId; bars: number } | { name: string; kind: 'air'; air: Air } | { name: string; kind: 'small' } | { name: string; kind: 'full' };
const jobs: Job[] = [
  ...(Object.keys(TUNES) as TuneId[]).map((id): Job => ({ name: `tune-${id}`, kind: 'tune', id, bars: TUNES[id].passes.length * 8 })),
  ...(['water', 'birds', 'fire', 'clock', 'cave'] as Air[]).map((air): Job => ({ name: `air-${air}`, kind: 'air', air })),
  { name: 'small', kind: 'small' },
  { name: 'full', kind: 'full' }, // the loudest piece, the loudest surroundings and a lot going on, with every slider at 10
];
const effects: Effect[] = ['door', 'gate', 'stairs', 'boat', 'open', 'close', 'jump', 'land', 'rung', 'down', 'wake'];
const grounds: Ground[] = ['grass', 'path', 'wood', 'stone', 'rug'];

const server = await createServer({ root: new URL('..', import.meta.url).pathname, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`${server.resolvedUrls!.local[0]}package.json`);

function wav(samples: Float32Array) {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + samples.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), 44 + i * 2));
  return b;
}
const loudest = (x: Float32Array, from: number, to: number) => x.subarray(Math.floor(from * RATE), Math.floor(to * RATE)).reduce((a, v) => Math.max(a, Math.abs(v)), 0);
const db = (x: number) => (x > 1e-6 ? (20 * Math.log10(x)).toFixed(1) : '-inf').padStart(6);

const problems: string[] = [];
const tasks = jobs.map(async (job) => {
  const base64: string = await page.evaluate(async ({ job, RATE, effects, grounds }: any) => {
    const { Synth } = await import('/src/sound/synth.ts' as string);
    const { FULL, level } = await import('/src/sound/sound.ts' as string);
    const { barSeconds } = await import('/src/sound/music.ts' as string);
    const seconds = job.kind === 'tune' ? barSeconds(job.id) * job.bars + 2 : job.kind === 'air' ? 24 : 24;
    const ctx = new OfflineAudioContext(1, Math.ceil(seconds * RATE), RATE);
    let seed = 11;
    const synth = new Synth(ctx, () => (seed = (seed * 48271) % 2147483647) / 2147483647);
    const all = synth.limiter(ctx.destination);
    const bus = synth.gain(job.kind === 'full' ? 0 : level(6) * FULL[job.kind === 'tune' ? 'music' : job.kind], all);
    if (job.kind === 'full') {
      const [music, air, small] = [synth.gain(FULL.music, all), synth.gain(FULL.air, all), synth.gain(FULL.small, all)];
      const room = synth.room('ward', music);
      for (let n = 0, at = 0.1; at < 22; n++) at += synth.playBar('ward', n, at, room);
      synth.startAir('fire', air, 0);
      for (let s = 0; s < 23; s++) { synth.chances('fire', air, s, s); synth.effect(effects[s % effects.length], small, s); synth.step('wood', s % 2 === 0, small, s + 0.05); }
    } else if (job.kind === 'tune') {
      const room = synth.room(job.id, bus);
      for (let n = 0, at = 0.1; n < job.bars; n++) at += synth.playBar(job.id, n, at, room);
    } else if (job.kind === 'air') {
      synth.startAir(job.air, bus, 0);
      for (let s = 0; s < 23; s++) synth.chances(job.air, bus, s, s);
    } else {
      effects.forEach((e: string, i: number) => synth.effect(e, bus, 0.1 + i));
      grounds.forEach((g: string, i: number) => [0, 1, 2, 3].forEach((k) => synth.step(g, k % 2 === 0, bus, 12.2 + i * 1.4 + k * 0.19)));
      [['', 'A bench.'], ['Porter', 'Good morning. You will want the ground floor.'], ['Child with a stick', 'Then I can write it again?'], ['Nurse', 'Mind the wet floor.']].forEach(([n, l], i) => synth.murmur(n, l, bus, 19.4 + i));
    }
    const data = (await ctx.startRendering()).getChannelData(0);
    const bytes = new Uint8Array(data.buffer);
    let s = '';
    for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(s);
  }, { job, RATE, effects, grounds });
  const raw = Buffer.from(base64, 'base64');
  const x = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  writeFileSync(new URL(`${job.name}.wav`, out), wav(x));
  // Loudness in half-second pieces, and the largest jump between two samples (a click, or a very sharp sound).
  const piece = RATE / 2;
  const rms: number[] = [];
  for (let i = 0; i + piece <= x.length; i += piece) rms.push(Math.sqrt(x.subarray(i, i + piece).reduce((a, v) => a + v * v, 0) / piece));
  const peak = x.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
  const loud = rms.filter((r) => r > 0.0008);
  const mean = Math.sqrt(loud.reduce((a, r) => a + r * r, 0) / Math.max(1, loud.length));
  let jump = 0;
  for (let i = 1; i < x.length; i++) jump = Math.max(jump, Math.abs(x[i] - x[i - 1]));
  if (x.some((v) => !Number.isFinite(v))) problems.push(`${job.name}: broken numbers`);
  if (peak > (job.kind === 'full' ? 0.96 : 0.6)) problems.push(`${job.name}: too loud, peak ${db(peak)} dB`);
  if (mean < 0.002) problems.push(`${job.name}: hardly audible`);
  const each = job.kind !== 'small' ? '' : `\n  ${[
    ...effects.map((e, i) => `${e} ${db(loudest(x, i + 0.1, i + 1.1))}`), ...grounds.map((g, i) => `${g} ${db(loudest(x, 12.2 + i * 1.4, 13.5 + i * 1.4))}`), `murmur ${db(loudest(x, 19.4, 24))}`,
  ].join('   ')}`;
  return `${job.name.padEnd(12)} ${(x.length / RATE).toFixed(0).padStart(4)} s   peak ${db(peak)} dB   when sounding ${db(mean)} dB   loudest half second ${db(Math.max(...rms))} dB   silent ${String(Math.round(100 * (1 - loud.length / rms.length))).padStart(3)} %   sharpest step ${jump.toFixed(3)}${each}`;
});
for (const line of await Promise.all(tasks)) console.log(line);
await browser.close();
await server.close();
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
