/**
 * Plays the built game in a real browser: walks from the gate to the desk upstairs with key presses, opens every
 * entry, talks to everyone, takes the word test, and repeats the essentials on a phone. Screenshots go to shots/.
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { WORDS } from '../src/association.ts';
import type { Facing } from '../src/art/people.ts';
import type { Thing, WorldMap } from '../src/world/types.ts';
import { burgholzli as place } from '../src/world/burgholzli.ts';
import { explore, STEP } from '../src/world/world.ts';
import { entries } from './load-content.ts';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const url = new URL('../dist/index.html', import.meta.url).href;
const shot = (name: string) => new URL(`../shots/${name}.png`, import.meta.url).pathname;
mkdirSync(new URL('../shots/', import.meta.url), { recursive: true });

const problems: string[] = [];
const check = (ok: unknown, what: string) => { if (!ok) problems.push(what); };
const KEY: Record<Facing, string> = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
const mapById = (id: string) => place.maps.find((m) => m.id === id)!;
const startSpot = { map: mapById(place.start.map), x: place.start.x, y: place.start.y };

/** A square to stand on, and the direction to face, for each thing in the world. */
const reachable = [...explore(place.maps, startSpot).values()];
function besides(map: WorldMap, ch: string) {
  for (const { spot, path } of reachable) {
    if (spot.map !== map) continue;
    for (const f of Object.keys(STEP) as Facing[]) {
      if (map.rows[spot.y + STEP[f][1]]?.[spot.x + STEP[f][0]] === ch) return { map: map.id, x: spot.x, y: spot.y, facing: f, path };
    }
  }
  throw new Error(`cannot stand beside "${ch}"`);
}
const things = place.maps.flatMap((m) => Object.entries(m.marks).filter(([, k]) => k.thing.kind !== 'door').map(([ch, k]) => ({ map: m, ch, thing: k.thing as Thing })));

const browser = await chromium.launch();
async function open(options: object, save?: object) {
  const context = await browser.newContext(options);
  if (save) await context.addInitScript((s: string) => localStorage.setItem('seeweg/1', s), JSON.stringify(save));
  const page = await context.newPage();
  page.on('pageerror', (e: Error) => problems.push(`script error: ${e.message}`));
  page.on('console', (m: { type(): string; text(): string }) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
  page.on('request', (r: { url(): string }) => { if (/^https?:/.test(r.url())) problems.push(`calls the network: ${r.url()}`); });
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  return page;
}
const at = (page: any): Promise<string> => page.evaluate(() => document.documentElement.dataset.at);
const wide = { viewport: { width: 1280, height: 800 } };

async function walkThrough() {
  const page = await open(wide);
  await page.screenshot({ path: shot('title') });
  await page.click('#start');
  const desk = things.find((t) => t.thing.kind === 'entry' && t.thing.id === 'wordlist')!;
  const goal = besides(desk.map, desk.ch);
  for (const f of goal.path) {
    const before = (await at(page)).split(':').slice(0, 2).join(':');
    await page.keyboard.down(KEY[f]);
    await page.waitForFunction((b: string) => !document.documentElement.dataset.at!.startsWith(`${b}:`), before, { polling: 'raf', timeout: 3000 });
    await page.keyboard.up(KEY[f]);
    await page.waitForFunction(() => document.documentElement.dataset.at!.endsWith('still'), null, { polling: 'raf', timeout: 3000 });
  }
  check((await at(page)).startsWith(`${goal.map}:${goal.x},${goal.y}:`), `walk ended at ${await at(page)}`);
  await page.keyboard.press(KEY[goal.facing]);
  await page.waitForTimeout(60);
  await page.keyboard.press('Space');
  await page.getByRole('button', { name: 'Sit down and try it' }).click();
  await page.getByRole('button', { name: 'Start the test' }).click();
  for (const [i, word] of WORDS.entries()) {
    check((await page.locator('.word').textContent()) === word, `word ${i + 1} should be "${word}"`);
    await page.waitForTimeout(i % 7 === 3 ? 420 : 60 + ((i * 37) % 90));
    if (i === 4) { await page.getByRole('button', { name: 'Nothing comes' }).click(); continue; }
    if (i === 6) await page.screenshot({ path: shot('test-word') });
    await page.keyboard.type(`reply${i}`);
    await page.keyboard.press('Enter');
  }
  await page.getByRole('button', { name: 'Go on' }).click();
  for (const i of WORDS.keys()) {
    if (i === 4) continue;
    await page.keyboard.type(i === 9 ? 'something else' : `reply${i}`);
    await page.keyboard.press('Enter');
  }
  check((await page.locator('.times tbody tr').count()) === 24, 'results list 24 words');
  check((await page.locator('.times .slow').count()) === 5, 'results mark five slow answers');
  check((await page.locator('.times small').count()) === 1, 'results mark the one changed answer');
  await page.screenshot({ path: shot('test-results') });
  await page.getByRole('button', { name: 'Copy into my notebook' }).click();
  const notes = await page.locator('#notes').inputValue();
  check(notes.includes('village: reply9') && notes.includes('then: something else'), 'notebook holds the answers');
  await page.screenshot({ path: shot('notebook') });
  await page.keyboard.press('Escape');
  await page.reload();
  check((await page.locator('#start').textContent()) === 'Keep walking', 'offers to continue');
  await page.click('#start');
  await page.keyboard.press('n');
  check((await page.locator('#notes').inputValue()) === notes, 'notebook survives a reload');
  await page.context().close();
}

async function visitEverything(list: typeof things) {
  for (const { map, ch, thing } of list) {
    const { path: _, ...spot } = besides(map, ch);
    const page = await open(wide, { read: [], notebook: '', at: spot });
    await page.click('#start');
    await page.waitForTimeout(80);
    if (['1', '4', '6', 'q', 'a'].includes(ch)) await page.screenshot({ path: shot(`world-${map.id}-${ch}`) });
    await page.keyboard.press('Space');
    if (thing.kind === 'entry') {
      const entry = entries.find((e) => e.id === thing.id)!;
      check((await page.locator('.entry h2').textContent({ timeout: 3000 })) === entry.title, `${thing.id}: opens`);
      check((await page.locator('.entry .sources li').count()) > 0, `${thing.id}: lists sources`);
      check(await page.evaluate(() => { const d = document.querySelector('dialog')!; return d.scrollWidth <= d.clientWidth; }), `${thing.id}: fits its width`);
      if (['complex', 'spielrein', 'shoemaker'].includes(thing.id)) await page.screenshot({ path: shot(`entry-${thing.id}`) });
      await page.keyboard.press('Escape');
      await page.waitForSelector('dialog', { state: 'detached', timeout: 2000 }).catch(() => problems.push(`${thing.id}: Escape should close it`));
    } else if (thing.kind !== 'door') {
      for (const line of thing.lines) {
        check((await page.locator('#talk-line').textContent()) === line, `${map.id} "${ch}": says "${line}"`);
        if (ch === 'j') await page.screenshot({ path: shot('talk') });
        await page.keyboard.press('Space');
      }
      check(await page.locator('#talk').isHidden(), `${map.id} "${ch}": conversation ends`);
    }
    await page.context().close();
  }
}

async function phone() {
  const spot = besides(mapById('downstairs'), '1');
  const page = await open(devices['iPhone 13'], { read: [], notebook: '', at: { map: spot.map, x: spot.x, y: spot.y, facing: spot.facing } });
  await page.screenshot({ path: shot('phone-title') });
  await page.tap('#start');
  await page.waitForTimeout(100);
  await page.screenshot({ path: shot('phone-world') });
  await page.tap('#act');
  await page.waitForSelector('.entry');
  await page.screenshot({ path: shot('phone-entry') });
  check(await page.evaluate(() => { const d = document.querySelector('dialog')!; return d.scrollWidth <= d.clientWidth; }), 'phone: entry fits');
  await page.getByRole('button', { name: 'Close' }).tap();
  const before = await at(page);
  const box = (await page.locator('#cross').boundingBox())!;
  await page.mouse.move(box.x + 72, box.y + 120);
  await page.mouse.down();
  await page.waitForTimeout(500);
  await page.mouse.up();
  check((await at(page)) !== before, 'phone: the cross walks');
  await page.locator('#open-about').tap();
  await page.screenshot({ path: shot('phone-about') });
  await page.context().close();
}

const third = Math.ceil(things.length / 3);
const results = await Promise.allSettled([walkThrough(), phone(), ...[0, 1, 2].map((i) => visitEverything(things.slice(i * third, (i + 1) * third)))]);
for (const r of results) if (r.status === 'rejected') problems.push(String(r.reason));
await browser.close();
if (problems.length) { console.error(`Playthrough found problems:\n${problems.map((p) => `  - ${p}`).join('\n')}`); process.exit(1); }
console.log(`Playthrough passed: ${things.length} things visited, word test completed, phone checked.`);
