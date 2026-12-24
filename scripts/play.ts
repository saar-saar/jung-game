/**
 * Plays the built game in a real browser: walks with key presses, opens every entry, talks to everyone, takes the word
 * test, goes into every dream and comes out both ways, finds things back on the map, and repeats the essentials on
 * a phone. Also listens to the real output, changes the settings, and tries the largest text on a phone.
 * Screenshots go to shots/.
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { WORDS } from '../src/association.ts';
import type { Facing } from '../src/art/people.ts';
import type { Level, Placed } from '../src/world/level.ts';
import { LEVELS } from '../src/world/levels.ts';
import { PLACES } from '../src/world/places.ts';
import { NOD } from '../src/modes/topdown.ts';
import { STRAYS } from '../src/strays.ts';
import { isSight, type Sight, type WorldMap } from '../src/world/types.ts';
import { around, explore, STEP } from '../src/world/world.ts';
import { entries, life } from './load-content.ts';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const url = new URL('../dist/index.html', import.meta.url).href;
const shot = (name: string) => new URL(`../shots/${name}.png`, import.meta.url).pathname;
mkdirSync(new URL('../shots/', import.meta.url), { recursive: true });

const problems: string[] = [];
const check = (ok: unknown, what: string) => { if (!ok) problems.push(what); };
const KEY: Record<Facing, string> = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
const maps = PLACES.flatMap((p) => p.maps);
const mapById = (id: string) => maps.find((m) => m.id === id)!;
const begin = PLACES[0].start;
const startSpot = { map: mapById(begin.map), x: begin.x, y: begin.y };

/** A square to stand on, and the direction to face, for each thing in the world. */
const reachable = [...explore(maps, startSpot).values()];
function besides(map: WorldMap, ch: string) {
  for (const { spot, path } of reachable) {
    if (spot.map !== map) continue;
    for (const f of Object.keys(STEP) as Facing[]) {
      if (map.rows[spot.y + STEP[f][1]]?.[spot.x + STEP[f][0]] === ch) return { map: map.id, x: spot.x, y: spot.y, facing: f, path };
    }
  }
  throw new Error(`cannot stand beside "${ch}"`);
}
const things = maps.flatMap((m) => Object.entries(m.marks).flatMap(([ch, { thing }]) => (isSight(thing) ? [{ map: m, ch, thing }] : [])));

const browser = await chromium.launch();
/** Chance puts nothing on the path, unless "dice" says otherwise: numbers from 0 up to 1, used in turn. */
async function open(options: object, save?: object, settings?: object, before?: () => void, dice = [0.99]) {
  const context = await browser.newContext(options);
  await context.addInitScript((throws: number[]) => { let i = 0; crypto.getRandomValues = ((a: Uint32Array) => { a[0] = throws[i++ % throws.length] * 2 ** 32; return a; }) as typeof crypto.getRandomValues; }, dice);
  if (before) await context.addInitScript(before);
  const page = await context.newPage();
  if (save || settings) {
    // Put the save in place from another file on the same disk, before the game opens. A script that runs at every load
    // is no use here: right after a reload it may find storage empty, and write over what the game saved.
    await page.goto(new URL('../package.json', import.meta.url).href);
    await page.evaluate((all: Record<string, string>) => { for (const [k, v] of Object.entries(all)) if (v) localStorage.setItem(k, v); }, { 'seeweg/1': save && JSON.stringify(save), 'seeweg/settings': settings && JSON.stringify(settings) });
  }
  page.on('pageerror', (e: Error) => problems.push(`script error: ${e.message}`));
  page.on('console', (m: { type(): string; text(): string }) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
  page.on('request', (r: { url(): string }) => { if (/^https?:/.test(r.url())) problems.push(`calls the network: ${r.url()}`); });
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  return page;
}
const at = (page: any): Promise<string> => page.evaluate(() => document.documentElement.dataset.at);
/** What the game says it is playing: state, piece, bar, surroundings, how loud. */
const heard = (page: any): Promise<string> => page.evaluate(() => document.documentElement.dataset.sound);
const fits = (page: any): Promise<boolean> => page.evaluate(() => { const d = document.querySelector('dialog') ?? document.getElementById('stage')!; return d.scrollWidth <= d.clientWidth; });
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

/** From the lower lake to Bollingen by boat, and Jung's three packets filled by lot. */
async function boatAndPackets() {
  const page = await open(wide, { read: [], notebook: '', at: { map: 'shore', x: 37, y: 10, facing: 'down' } });
  await page.click('#start');
  await page.keyboard.down('ArrowLeft');
  await isAt(page, '^tower:18,20:', 'the boat goes to Bollingen');
  check((await heard(page)).startsWith('running:tower:'), `sound: Bollingen has its own music, not ${await heard(page)}`);
  await page.keyboard.up('ArrowLeft');
  await isAt(page, 'still$', 'gets out');
  await page.waitForTimeout(400);
  await page.screenshot({ path: shot('jetty') });
  await page.keyboard.down('ArrowLeft');
  await isAt(page, '^shore:37,10:', 'the boat goes back');
  await page.keyboard.up('ArrowLeft');
  await page.context().close();

  const desk = things.find((t) => t.thing.kind === 'entry' && t.thing.id === 'marriages')!;
  const { path: _, ...spot } = besides(desk.map, desk.ch);
  for (const [name, options] of [['packets', wide], ['phone-packets', devices['iPhone 13']]] as const) {
    const p = await open(options, { read: [], notebook: '', at: spot });
    const click = (label: string) => p.getByRole('button', { name: label }).click();
    await p.click('#start');
    await p.waitForTimeout(80);
    await p.keyboard.press('Space');
    await click('Open the packets');
    for (const [i, nr] of ['first', 'second', 'third'].entries()) {
      await click(`Open the ${nr} packet`);
      check((await p.locator('.bars span').count()) === 50, `${name}: fifty columns in the ${nr} packet`);
      check((await p.locator('.bars .best').count()) >= 1, `${name}: something stands out in the ${nr} packet`);
      if (i === 0) await p.screenshot({ path: shot(name) });
    }
    if (name === 'packets') {
      const box = (await p.locator('.bars').boundingBox())!;
      await p.mouse.move(box.x + box.width * 0.99, box.y + 20);
      check((await p.locator('.readout').textContent())!.startsWith('Number 50:'), 'packets: pointing at a column names it');
    }
    await click('Lay them side by side');
    check((await p.locator('.times tbody tr').count()) === 3, `${name}: three packets side by side`);
    check(await p.evaluate(() => { const d = document.querySelector('dialog')!; return d.scrollWidth <= d.clientWidth; }), `${name}: fits its width`);
    await p.screenshot({ path: shot(`${name}-result`) });
    await click('Copy into my notebook');
    check((await p.locator('#notes').inputValue()).includes('220 couples: number'), `${name}: the notebook holds the result`);
    await p.context().close();
  }
}

async function visitEverything(list: typeof things) {
  for (const { map, ch, thing } of list) {
    const { path: _, ...spot } = besides(map, ch);
    const page = await open(wide, { read: [], notebook: '', at: spot });
    await page.click('#start');
    await page.waitForTimeout(80);
    if (['1', '3', '6', 'q', 'a', 'i', 'x', '9'].includes(ch)) await page.screenshot({ path: shot(`world-${map.id}-${ch}`) });
    await page.keyboard.press('Space');
    await seeThrough(page, thing, `${map.id} "${ch}"`, 'Space');
    await page.context().close();
  }
}
/** Reads an entry or a conversation to its end. */
async function seeThrough(page: any, thing: Sight, where: string, next: string) {
  if (thing.kind === 'entry') {
    const entry = entries.find((e) => e.id === thing.id)!;
    check((await page.locator('.entry h2').textContent({ timeout: 3000 })) === entry.title, `${thing.id}: opens`);
    check((await page.locator('.entry .sources li').count()) > 0, `${thing.id}: lists sources`);
    check((await page.locator('.entry .unknown').allTextContents()).join() === (entry.unknown ? `What we don’t know: ${entry.unknown}` : ''), `${thing.id}: says what we don’t know, if there is anything`);
    check((await page.locator('.entry .when p b').textContent())!.startsWith(String(entry.when[0])), `${thing.id}: says when`);
    check(await page.evaluate(() => { const d = document.querySelector('dialog')!; return d.scrollWidth <= d.clientWidth; }), `${thing.id}: fits its width`);
    if (['complex', 'shoemaker', 'africa', 'page9', 'presidency', 'october1913', 'spielrein', 'sun', 'verdicts', 'toni', 'hero', 'philemon', 'types', 'redbook', 'marriages', 'beetle', 'goldenflower', 'lullaby', 'job'].includes(thing.id)) await page.screenshot({ path: shot(`entry-${thing.id}`) });
    await page.keyboard.press('Escape');
    await page.waitForSelector('dialog', { state: 'detached', timeout: 2000 }).catch(() => problems.push(`${thing.id}: Escape should close it`));
    return;
  }
  for (const line of thing.lines) {
    check((await page.locator('#talk-line').textContent()) === line, `${where}: says "${line}"`);
    if (thing.kind === 'person' && thing.name === 'Porter') await page.screenshot({ path: shot('talk') });
    await page.keyboard.press(next);
  }
  check(await page.locator('#talk').isHidden(), `${where}: conversation ends`);
}

const isAt = (page: any, pattern: string, what: string, timeout = 8000) =>
  page.waitForFunction((p: string) => new RegExp(p).test(document.documentElement.dataset.at!), pattern, { polling: 'raf', timeout })
    .catch(async () => { throw new Error(`${what}: still at ${await at(page)}`); });

/** Down the hatch, across the stage to the mask, and awake again. All with real key presses. */
async function goDown() {
  const page = await open(wide, { read: [], notebook: '', at: { map: 'boathouse', x: 7, y: 5, facing: 'up' } });
  await page.click('#start');
  await page.keyboard.down('ArrowUp');
  await isAt(page, '^below:', 'steps onto the hatch');
  check(/^running:below:\d+:cave:/.test(await heard(page)), `sound: the descent has its own music, not ${await heard(page)}`);
  await page.keyboard.up('ArrowUp');
  await page.waitForTimeout(500);
  await page.screenshot({ path: shot('below-arrive') });
  await page.keyboard.down('ArrowDown');
  await isAt(page, '^below:6,10:.*still', 'climbs down');
  await page.keyboard.up('ArrowDown');
  await page.keyboard.down('ArrowRight');
  await isAt(page, '^below:14,10', 'walks right');
  await page.keyboard.down('Space');
  await isAt(page, '^below:1[5-8],9', 'jumps onto the platform');
  await page.keyboard.up('Space');
  await page.keyboard.up('ArrowRight');
  await isAt(page, 'still$', 'lands');
  const [x] = (await at(page)).split(':')[1].split(',').map(Number);
  if (x > 16) { await page.keyboard.down('ArrowLeft'); await isAt(page, '^below:16,', 'steps back'); await page.keyboard.up('ArrowLeft'); }
  await isAt(page, 'still$', 'stands');
  await page.screenshot({ path: shot('below-stage') });
  check((await page.locator('#prompt').textContent()) === 'Enter to look', 'below: says how to look');
  await page.keyboard.press('Enter');
  check((await page.locator('.entry h2').textContent({ timeout: 3000 })) === 'The mask', 'below: the mask opens');
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog', { state: 'detached', timeout: 2000 });
  check((await at(page)).startsWith('below:'), 'below: closing a page does not wake you');
  await page.keyboard.press('Escape');
  await isAt(page, '^boathouse:7,4:.*still', 'Escape wakes you in the boathouse');
  await page.waitForTimeout(300);
  await page.screenshot({ path: shot('boathouse') });
  await page.context().close();
}

/** How the title looks when you left off in Küsnacht, or below. */
async function titles() {
  const gate = reachable.find((r) => r.spot.map.id === 'garden')!;
  for (const [name, at] of [['title-kusnacht', { map: 'garden', x: gate.spot.x, y: gate.spot.y }], ['title-below', { map: 'below', x: 14, y: 10 }]] as const) {
    const page = await open(wide, { read: [], notebook: '', at: { ...at, facing: 'down' } });
    await page.waitForTimeout(300);
    await page.screenshot({ path: shot(name) });
    await page.context().close();
  }
}

/** Every figure in the levels seen from the side, some of them out through the monster. */
async function visitFigures(list: { level: Level; mark: Placed }[]) {
  for (const { level, mark: m } of list) {
    const page = await open(wide, { read: [], notebook: '', at: { map: level.id, x: m.x, y: m.y, facing: 'down' } });
    await page.click('#start');
    await isAt(page, `^${level.id}:${m.x},${m.y}:.*still$`, `${level.id} "${m.ch}": starts where it was saved`);
    await page.waitForTimeout(level.layerAt(m.y).light ? 1100 : 350);
    await page.screenshot({ path: shot(`${level.id}-${m.ch}`) });
    await page.keyboard.press('Enter');
    await seeThrough(page, m.thing as Sight, `${level.id} "${m.ch}"`, 'Space');
    if (m.ch === '8' && level.id === 'below') {
      await page.keyboard.down('ArrowRight');
      await isAt(page, '^garden:', 'walks out through the monster');
      await page.keyboard.up('ArrowRight');
      await page.waitForTimeout(500);
      await page.screenshot({ path: shot('garden-after') });
    }
    await page.context().close();
  }
}

/** Lies down at the hospital, wakes up in bed; opens the slab in the cellar, climbs down and leaves through the light. */
async function lieDown() {
  const page = await open(wide, { read: [], notebook: '', at: { map: 'upstairs', x: 27, y: 10, facing: 'up' } });
  await page.click('#start');
  await page.keyboard.press('m');
  check((await page.locator('.way').count()) === 3, 'map: says which three rooms lead somewhere new');
  check((await page.locator('#area-dream').count()) === 0, 'map: does not say where');
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog', { state: 'detached' });
  await page.screenshot({ path: shot('bed') });
  await page.keyboard.down('ArrowUp');
  await isAt(page, '^dream:6,16:', 'lies down');
  check(/^running:dream:\d+:clock:/.test(await heard(page)), `sound: the dreamt house has its own music, not ${await heard(page)}`);
  await page.keyboard.up('ArrowUp');
  await page.waitForTimeout(500);
  await page.screenshot({ path: shot('dream-arrive') });
  await page.keyboard.down('ArrowLeft');
  await isAt(page, '^upstairs:27,10:', 'gets up again beside the bed');
  await page.keyboard.up('ArrowLeft');
  await isAt(page, 'still$', 'stands up');
  await page.keyboard.press('m');
  check((await page.locator('.way').count()) === 2, 'map: two rooms left that lead somewhere new');
  check((await page.locator('#area-dream').count()) === 1, 'map: shows the house once you have been there');
  await page.screenshot({ path: shot('map-dream') });
  await page.context().close();

  const down = await open(wide, { read: [], notebook: '', at: { map: 'dream', x: 28, y: 34, facing: 'down' } });
  await down.click('#start');
  await down.waitForTimeout(400);
  await down.keyboard.down('ArrowDown');
  await down.waitForTimeout(500);
  await down.keyboard.up('ArrowDown');
  check((await at(down)).startsWith('dream:28,34:'), 'the slab is shut at first');
  await down.keyboard.press('Enter');
  for (let i = 0; i < 2; i++) await down.keyboard.press('Space');
  await down.waitForTimeout(100);
  await down.screenshot({ path: shot('dream-open') });
  await down.keyboard.down('ArrowDown');
  await isAt(down, '^dream:28,39:.*still', 'climbs down through the open slab');
  await down.keyboard.up('ArrowDown');
  await down.waitForTimeout(700);
  await down.screenshot({ path: shot('dream-under') });
  await down.keyboard.down('ArrowLeft');
  await isAt(down, '^dream:1[0-2],4[1-3]:', 'drops into the lowest cave');
  await down.keyboard.up('ArrowLeft');
  await down.reload();
  await down.click('#start');
  await isAt(down, '^dream:1[0-9],4[13]:', 'wakes in the cave after a reload');
  await down.keyboard.down('ArrowRight');
  await isAt(down, '^upstairs:27,10:', 'leaves through the light and is back beside the bed');
  await down.keyboard.up('ArrowRight');
  await down.context().close();
}

/** Falls asleep by the fire at Bollingen, gets out of bed again, kneeling beside his father, and out by the little door. */
async function goUp() {
  const page = await open(wide, { read: [], notebook: '', at: { map: 'hearth', x: 2, y: 8, facing: 'left' } });
  await page.click('#start');
  // The game runs slower than the clock when many windows are open, so this waits for what happens and not for how long.
  const sounds = (loud: string, what: string) => page.waitForFunction((l: string) => document.documentElement.dataset.sound!.endsWith(`:${l}`), loud, { polling: 'raf', timeout: 30_000 })
    .catch(async () => { throw new Error(`${what}: still ${await heard(page)}`); });
  await sounds('0.35', 'the sound drops when your eyes begin to close');
  await page.waitForTimeout(NOD / 2);
  await page.screenshot({ path: shot('drowsy') });
  await page.keyboard.down('ArrowLeft');
  await sounds('1', 'the first key wakes you');
  await page.keyboard.up('ArrowLeft');
  check((await at(page)).startsWith('hearth:2,8:'), 'waking up leaves you by the fire');
  await sounds('0.35', 'and then it starts again');
  await isAt(page, '^above:33,47:', 'falls asleep by the fire', 30_000);
  check(/^running:hall:\d+:clock:/.test(await heard(page)), `sound: his father’s house has its own music, not ${await heard(page)}`);
  await page.waitForTimeout(500);
  await page.screenshot({ path: shot('above-arrive') });
  await page.keyboard.press('m');
  await page.waitForSelector('.map');
  await page.screenshot({ path: shot('map-above') });
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog', { state: 'detached' });
  await page.keyboard.down('ArrowRight');
  await isAt(page, '^hearth:2,8:right', 'gets out of bed and stands with their back to the fire');
  await page.keyboard.up('ArrowRight');
  await page.context().close();

  const kneel = await open(wide, { read: ['millimetre'], notebook: '', at: { map: 'above', x: 16, y: 17, facing: 'down' } });
  await kneel.click('#start');
  await kneel.waitForTimeout(400);
  await kneel.keyboard.down('ArrowDown');
  await kneel.waitForTimeout(250);
  await kneel.screenshot({ path: shot('above-kneel-1') });
  await kneel.waitForTimeout(600);
  await kneel.screenshot({ path: shot('above-kneel-2') });
  await kneel.waitForTimeout(900);
  await kneel.screenshot({ path: shot('above-kneel-3') });
  check((await at(kneel)).startsWith('above:17,17:'), `kneels beside him, not at ${await at(kneel)}`);
  await kneel.keyboard.up('ArrowDown');
  await kneel.keyboard.down('ArrowLeft');
  await isAt(kneel, '^above:1[0-4],17:', 'gets up and walks off');
  await kneel.keyboard.up('ArrowLeft');
  await kneel.context().close();

  const door = await open(wide, { read: [], notebook: '', at: { map: 'above', x: 31, y: 5, facing: 'down' } });
  await door.click('#start');
  await door.keyboard.down('ArrowRight');
  await isAt(door, '^hearth:2,8:right', 'the little door leads back to the fire');
  await door.keyboard.up('ArrowRight');
  await door.context().close();
}

/** What you've read can be found back: by searching, by place and by time. */
async function findBack() {
  const gone = async (page: any, what: string) => page.waitForSelector('dialog', { state: 'detached', timeout: 2000 }).catch(() => problems.push(`${what}: should close`));
  const gardener = things.find((t) => t.thing.kind === 'person' && t.thing.name === 'Gardener')!;
  const { path: _, ...spot } = besides(gardener.map, gardener.ch);
  // A save from before the map existed: no list of people met, nothing about having been below.
  const page = await open(wide, { read: ['hero', 'spielrein', 'sun'], notebook: 'mine', at: spot });
  await page.click('#start');
  await page.waitForTimeout(80);
  await page.keyboard.press('Space');
  await page.keyboard.press('Escape');
  await page.keyboard.press('m');
  check((await page.locator('.room .title').count()) === 3, 'map: lists the three pages read');
  const asleep = LEVELS.filter((l) => l.id !== 'below').flatMap((l) => l.placed.filter((m) => m.thing.kind === 'entry')).length;
  check((await page.locator('.plan .nr').count()) === entries.length - asleep, 'map: every page has its number on a plan, except in the dreams not yet dreamt');
  check((await page.locator('.plan .nr.read').count()) === 3, 'map: three numbers are filled in');
  check((await page.locator('#area-below').count()) === 1, 'map: shows the descent to someone who has read something there');
  check((await page.locator('.you').count()) === 1, 'map: shows where you are');
  check((await page.locator('details').count()) === 0, 'map: keeps no conversation that was not finished');
  await page.screenshot({ path: shot('map') });
  await page.keyboard.type('the man who saw a tail on the sun');
  check((await page.locator('.lines .title').first().textContent())!.startsWith('The sun has a tail'), 'search: finds a half-remembered sentence');
  await page.screenshot({ path: shot('map-search') });
  await page.locator('.lines .title').first().click();
  check((await page.locator('.entry h2').textContent()) === 'The sun has a tail', 'search: opens the page');
  check((await page.locator('.entry mark').count()) > 0, 'search: marks the words on the page');
  await page.screenshot({ path: shot('entry-found') });
  await page.keyboard.press('Escape');
  await page.waitForSelector('.map');
  check((await page.locator('#find').inputValue()) === 'the man who saw a tail on the sun', 'search: is still there after closing the page');
  await page.fill('#find', 'gardener');
  check((await page.locator('.lines li').count()) === 0, 'search: does not find an unfinished conversation');
  await page.fill('#find', 'Bleuler Kraepelin');
  check(/haven’t read yet/.test((await page.locator('.map [role=status]').textContent())!), 'search: says when it is in something unread');
  await page.click('[data-order=latest]');
  check((await page.locator('.lines .title').first().textContent())!.startsWith('The sun has a tail'), 'latest first: starts with what was opened last');
  await page.locator('.lines .title').nth(1).click();
  await page.getByRole('button', { name: 'Write about this' }).click();
  await page.waitForTimeout(100);
  check(await page.locator('#notes').isVisible(), 'map: writing about a page opens the notebook');
  await page.keyboard.press('Escape');
  await gone(page, 'notebook');
  await seeThrough(page, { ...gardener.thing, lines: (gardener.thing as { lines: string[] }).lines.slice(0) } as Sight, 'the gardener, again', 'Space');
  await page.click('#open-map');
  await page.fill('#find', 'beans');
  check((await page.locator('.lines b').allTextContents()).includes('Gardener'), 'search: finds what someone said');
  await page.fill('#find', '');
  await page.keyboard.press('Escape');
  await gone(page, 'map');
  await page.click('#open-about');
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('button', { name: 'Erase my notebook and start over' }).click();
  await page.waitForFunction(() => document.getElementById('start')!.textContent === 'Start walking', null, { timeout: 3000 }).catch(() => problems.push('start over: forgets the position'));
  const left = await page.evaluate(() => localStorage.getItem('seeweg/1') ?? '');
  check(!left.includes('hero') && !left.includes('mine'), `start over: erases everything, but this is left: ${left}`);
  await page.context().close();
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
  await page.locator('#open-map').tap();
  check(await page.evaluate(() => { const d = document.querySelector('dialog')!; return d.scrollWidth <= d.clientWidth; }), 'phone: map fits');
  await page.screenshot({ path: shot('phone-map') });
  await page.locator('#find').tap();
  await page.keyboard.type('sewing');
  await page.screenshot({ path: shot('phone-search') });
  check((await page.locator('.lines .title').first().boundingBox())!.y < 330, 'phone: results show above the keyboard');
  await page.getByRole('button', { name: 'Close' }).tap();
  await page.waitForSelector('dialog', { state: 'detached' });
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

  const down = await open(devices['iPhone 13'], { read: [], notebook: '', at: { map: 'below', x: 14, y: 10, facing: 'down' } });
  await down.tap('#start');
  await isAt(down, '^below:14,10:.*still$', 'phone: starts below');
  await down.waitForTimeout(400);
  await down.screenshot({ path: shot('phone-below') });
  const jump = (await down.locator('#jump').boundingBox())!;
  await down.mouse.move(jump.x + 40, jump.y + 40);
  await down.mouse.down();
  await isAt(down, '^below:14,[89]:', 'phone: the button jumps');
  await down.mouse.up();
  await isAt(down, 'still$', 'phone: lands');
  await down.tap('#wake');
  await isAt(down, '^boathouse:', 'phone: the button wakes you');
  await down.context().close();
}

/** Something lies on the path. You can't pass it without looking, it asks what you make of it, and the map keeps count. */
async function onThePath() {
  const garden = mapById('garden');
  const door = { x: garden.rows.findIndex((r) => r.includes('d')), at: 0 };
  door.at = garden.rows[door.x].indexOf('d');
  const [ox, oy] = [door.at, door.x + 1];
  const squares = around(garden, ox, oy, 3, 8);
  const ahead = squares.findIndex(([x, y]) => x === ox && y === oy + 4);
  const nth = (i: number, of: number) => (i + 0.5) / of;
  const key = nth(STRAYS.findIndex((s) => s.id === 'key'), STRAYS.length);
  const dice = [0.1, key, nth(ahead, squares.length), 0.7];
  for (const [name, options] of [['path', wide], ['phone-path', devices['iPhone 13']]] as const) {
    const page = await open(options, { read: ['theft'], notebook: '', at: { map: 'hall', x: 15, y: 11, facing: 'down' } }, undefined, undefined, dice);
    await page.click('#start');
    await page.keyboard.down('ArrowDown');
    await page.waitForSelector('#talk-choice', { timeout: 8000 });
    await page.keyboard.up('ArrowDown');
    check((await at(page)).startsWith(`garden:${ox},${oy + 3}:`), `${name}: stops in front of it, not at ${await at(page)}`);
    check((await page.locator('#talk-line').textContent())!.startsWith(STRAYS.find((s) => s.id === 'key')!.line), `${name}: says what it is`);
    await page.waitForTimeout(150);
    await page.screenshot({ path: shot(name) });
    if (name === 'path') {
      await page.keyboard.press('Enter');
      check(await page.locator('#talk-choice').isVisible(), 'path: pressing on doesn’t choose for you');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('Enter');
    } else await page.tap('#talk-yes');
    check((await page.locator('#talk-line').textContent())!.includes('The map will remember'), `${name}: explains itself the first time`);
    await page.locator('#talk-next').click();
    check(await page.locator('#talk').isHidden(), `${name}: lets you go`);
    await page.locator('#open-map').click();
    await page.getByRole('button', { name: 'one thing' }).click();
    check((await page.locator('.found li').count()) === 1 && (await page.locator('.found').textContent())!.includes('Seventy francs'), `${name}: keeps it, with the page it fitted`);
    check((await page.locator('.twelve .fits').count()) === 1, `${name}: shows which of the twelve would fit`);
    check(await fits(page), `${name}: the panel fits`);
    await page.screenshot({ path: shot(`${name}-count`) });
    await page.getByRole('button', { name: 'Seventy francs' }).click();
    check((await page.locator('.entry h2').textContent()) === 'Seventy francs', `${name}: opens that page`);
    await page.keyboard.press('Escape');
    await page.waitForSelector('.finds');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.map');
    await page.keyboard.press('Escape');
    await page.waitForSelector('dialog', { state: 'detached' });
    await page.context().close();
  }
}

/** The map on every shape of screen, his life year by year, and nothing given away about dreams not found yet. */
async function lakeAndLife() {
  const shapes = { desktop: wide, 'iphone-13': devices['iPhone 13'], 'iphone-se': devices['iPhone SE'], sideways: devices['iPhone 13 landscape'], tablet: devices['iPad Mini'] };
  await Promise.all(Object.entries(shapes).flatMap(([name, options]) => [[], LEVELS.map((l) => l.id)].map(async (down) => {
    const page = await open(options, { read: [], notebook: '', down, at: { map: 'garden', x: 16, y: 13, facing: 'down' } });
    await page.click('#start');
    if (name === 'sideways') {
      check(await page.evaluate(() => document.getElementById('stage')!.clientHeight >= innerHeight - 1), 'sideways: the world fills the screen');
      const box = (await page.locator('#cross').boundingBox())!;
      await page.mouse.move(box.x + 72, box.y + 24);
      await page.mouse.down();
      await isAt(page, '^garden:16,1[012]:', 'sideways: the cross walks');
      await page.mouse.up();
      await page.screenshot({ path: shot('phone-sideways') });
    }
    await page.click('#open-map');
    const clash: string[] = await page.evaluate(() => {
      const box = (e: Element) => ({ name: e.textContent!, r: e.getBoundingClientRect() });
      const picture = document.querySelector('.picture')!.getBoundingClientRect();
      const signs = [...document.querySelectorAll('.signs > *')].map(box);
      const all = [...signs, box(document.querySelector('.map .close')!)];
      return [
        ...signs.filter(({ r }) => r.left < picture.left - 1 || r.right > picture.right + 1 || r.top < picture.top - 1 || r.bottom > picture.bottom + 1).map((s) => `${s.name} sticks out`),
        ...all.flatMap((a, i) => all.slice(i + 1).filter((b) => a.r.left < b.r.right && b.r.left < a.r.right && a.r.top < b.r.bottom && b.r.top < a.r.bottom).map((b) => `${a.name} over ${b.name}`)),
      ];
    });
    check(!clash.length, `map, ${name}${down.length ? '' : ', nothing dreamt'}: ${clash.join('; ')}`);
    check(await fits(page), `map, ${name}: fits its width`);
    await page.screenshot({ path: shot(`lake-${name}${down.length ? '' : '-new'}`) });
    check((await page.locator('.signs button').count()) === 4 + down.length, `map, ${name}: a dream nobody has found has no name yet`);
    await page.context().close();
  })));

  const board = besides(mapById('garden'), 'l');
  const page = await open(wide, { read: ['hero', 'knife', 'breuer'], notebook: '', at: { map: board.map, x: board.x, y: board.y, facing: board.facing } });
  await page.click('#start');
  await page.waitForTimeout(80);
  await page.keyboard.press('Space');
  await page.waitForSelector('.chapter');
  check((await page.locator('.chapter').count()) === life.chapters.length, 'life: every chapter is there');
  check((await page.locator('.chapter .title').count()) === 3, 'life: shows the pages you’ve read');
  const top = await page.evaluate(() => document.getElementById('life-freud')!.getBoundingClientRect().top);
  check(top > 0 && top < 60, `life: the board in Küsnacht opens at the years he came there, not ${top}`);
  await page.screenshot({ path: shot('life') });
  await page.locator('.chapter .title').first().click();
  check((await page.locator('.entry h2').textContent()) === 'The house was already there', 'life: starts with the earliest page');
  await page.getByRole('button', { name: 'His life, year by year' }).click();
  await page.waitForSelector('.chapter');
  check((await page.locator('[data-order=life]').getAttribute('aria-pressed')) === 'true', 'life: the page leads back to its years');
  await page.keyboard.press('Escape');
  await page.context().close();
}

/** Sound that is really there, and that keeps quiet when it should. */
async function listenIn() {
  const tap = () => {
    const connect = AudioNode.prototype.connect as (...a: unknown[]) => unknown;
    AudioNode.prototype.connect = function (this: AudioNode, to: unknown, ...rest: unknown[]) {
      if (to instanceof AudioDestinationNode) {
        const a = this.context.createAnalyser();
        a.fftSize = 32768;
        connect.call(this, a);
        (window as any).loudness = () => { const x = new Float32Array(a.fftSize); a.getFloatTimeDomainData(x); return Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length); };
      }
      return connect.call(this, to, ...rest);
    } as typeof AudioNode.prototype.connect;
  };
  const loud = (page: any): Promise<number> => page.evaluate(() => (window as any).loudness?.() ?? 0);
  const desk = things.find((t) => t.thing.kind === 'entry' && t.thing.id === 'wordlist')!;
  const { path: _, ...spot } = besides(desk.map, desk.ch);
  const page = await open(wide, { read: [], notebook: '', at: spot }, undefined, tap);
  check((await loud(page)) === 0, 'sound: none before you start');
  await page.click('#start');
  await page.waitForFunction(() => (window as any).loudness() > 0.004, null, { timeout: 8000 }).catch(() => problems.push('sound: nothing comes out'));
  await page.keyboard.press('Space');
  await page.waitForSelector('.entry');
  await page.waitForFunction(() => document.documentElement.dataset.sound!.endsWith(':0.35'), null, { timeout: 2000 }).catch(() => problems.push('sound: softer while reading'));
  await page.getByRole('button', { name: 'Sit down and try it' }).click();
  await page.waitForTimeout(2600);
  check((await loud(page)) < 0.0002, `sound: silent during the word test, not ${await loud(page)}`);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.documentElement.dataset.sound!.endsWith(':1'), null, { timeout: 2000 }).catch(() => problems.push('sound: comes back after the test'));
  await page.click('#open-settings');
  await page.getByRole('button', { name: 'Sound is on' }).click();
  await page.waitForFunction(() => document.documentElement.dataset.sound!.startsWith('suspended'), null, { timeout: 2000 }).catch(() => problems.push('sound: can be switched off'));
  await page.reload();
  check((await page.locator('#sound').textContent()) === 'Sound is off', 'sound: stays off after a reload');
  await page.click('#start');
  await page.waitForTimeout(300);
  check((await heard(page)).startsWith('off:'), 'sound: switched off, nothing is started at all');
  await page.context().close();
}

/** Other keys, less movement, larger text; kept after a reload and after starting over. */
async function otherwise() {
  const desk = things.find((t) => t.thing.kind === 'entry' && t.thing.id === 'wordlist')!;
  const { path: _, ...spot } = besides(desk.map, desk.ch);
  const swiss = () => Object.defineProperty(navigator, 'keyboard', { value: { getLayoutMap: async () => new Map([['KeyZ', 'y'], ['KeyY', 'z'], ['KeyJ', 'j']]) } });
  const page = await open(wide, { read: ['hero'], notebook: 'mine', at: spot }, undefined, swiss);
  const says = () => page.locator('.settings .status').textContent();
  const key = async (row: string, slot: number, press: string) => { await page.getByRole('row', { name: row }).getByRole('button').nth(slot).click(); await page.keyboard.press(press); return says(); };
  await page.click('#start');
  await page.click('#open-settings');
  check((await key('Look at something', 0, 'j')) === 'J: look at something.', `keys: says what J does now, not "${await says()}"`);
  check((await key('Open the map', 0, 'n'))!.includes('“Open the notebook” is now on M'), `keys: two actions trade keys, not "${await says()}"`);
  check((await key('Look at something', 1, 'Escape')) === 'Left as it was.' && await page.locator('.settings').isVisible(), 'keys: Escape cancels and leaves the panel open');
  check((await key('Look at something', 1, 'Space'))!.includes('In a dream a shared key jumps') === false, 'keys: Space can come back as a second key');
  check((await key('Jump', 1, 'j'))!.includes('Looking needs one'), `keys: keeps a way to look below ground, not "${await says()}"`);
  check((await key('Open the map', 1, 'F5'))!.includes('can’t be used'), 'keys: leaves the browser its own');
  await page.screenshot({ path: shot('settings-keys') });
  await page.getByRole('button', { name: 'Less', exact: true }).click();
  await page.getByRole('button', { name: 'Larger', exact: true }).click();
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog', { state: 'detached' });
  await page.keyboard.press('j');
  check(await page.locator('.entry').isVisible(), 'keys: J looks');
  await page.screenshot({ path: shot('entry-larger') });
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog', { state: 'detached' });
  await page.keyboard.press('n');
  check(await page.locator('.map').isVisible(), 'keys: N opens the map');
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog', { state: 'detached' });
  await page.click('#open-about');
  check((await page.locator('.about').textContent())!.includes('To look at whatever you’re facing: J or Space.'), 'about: names the keys you chose');
  check((await page.locator('.about').textContent())!.includes('To jump: Space or Y'), 'about: goes by what is printed on a Swiss keyboard');
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('button', { name: 'Erase my notebook and start over' }).click();
  await page.waitForFunction(() => document.getElementById('start')!.textContent === 'Start walking', null, { timeout: 3000 }).catch(() => problems.push('settings: starting over works'));
  check((await page.locator('#controls-hint').textContent()) === 'Arrow keys to walk, J or Space to look at what you’re facing.', `settings: survive starting over, not "${await page.locator('#controls-hint').textContent()}"`);
  check(await page.evaluate(() => document.documentElement.matches('.calm.large')), 'settings: movement and text size survive starting over');
  await page.click('#open-settings');
  await page.getByRole('button', { name: 'Usual keys' }).click();
  await page.keyboard.press('Escape');
  check((await page.locator('#controls-hint').textContent()) === 'Arrow keys to walk, Space or Enter to look at what you’re facing.', 'keys: go back to the usual ones');
  await page.context().close();
}

/** The largest text on a phone: nothing runs off the side, and no conversation outgrows its box. */
async function largest() {
  const long = things.flatMap((t) => (t.thing.kind === 'entry' ? [] : [{ ...t, size: Math.max(...t.thing.lines.map((l) => l.length)) }])).sort((a, b) => b.size - a.size)[0];
  const pages = ['wordlist', 'marriages', 'types', 'redbook'].map((id) => things.find((t) => t.thing.kind === 'entry' && t.thing.id === id)!);
  await Promise.all([long, ...pages].map(async ({ map, ch, thing }) => {
    const { path: _, ...spot } = besides(map, ch);
    const page = await open(devices['iPhone 13'], { read: ['hero'], notebook: '', at: spot }, { text: 3 });
    const name = `largest text, ${map.id} "${ch}"`;
    check(await fits(page), `${name}: the title fits`);
    await page.tap('#start');
    await page.waitForTimeout(80);
    await page.tap('#act');
    if (thing.kind !== 'entry') {
      const whole = () => page.evaluate(() => { const [t, s] = ['talk', 'stage'].map((id) => document.getElementById(id)!); return t.scrollHeight <= t.clientHeight + 1 && t.getBoundingClientRect().top >= s.getBoundingClientRect().top; });
      for (let i = 0; i < thing.lines.length; i++) { check(await whole(), `${name}: line ${i + 1} fits`); if (i === 0) await page.screenshot({ path: shot('phone-largest-talk') }); await page.tap('#talk-next'); }
      for (const id of ['open-map', 'open-notebook', 'open-about', 'open-settings']) {
        await page.tap(`#${id}`);
        check(await fits(page), `largest text: ${id} fits`);
        await page.screenshot({ path: shot(`phone-largest-${id.slice(5)}`) });
        await page.keyboard.press('Escape');
        await page.waitForSelector('dialog', { state: 'detached' });
      }
    } else {
      check(await fits(page), `${name}: the page fits`);
      if (thing.id === 'types') await page.screenshot({ path: shot('phone-largest-entry') });
      if (thing.id === 'wordlist') {
        await page.getByRole('button', { name: 'Sit down and try it' }).tap();
        await page.getByRole('button', { name: 'Start the test' }).tap();
        check(await fits(page), `${name}: the word test fits`);
        for (const again of [false, true]) {
          for (const i of WORDS.keys()) { await page.keyboard.type(`reply${i}`); await page.keyboard.press('Enter'); }
          if (!again) await page.getByRole('button', { name: 'Go on' }).tap();
        }
        check(await fits(page), `${name}: the results fit`);
        await page.screenshot({ path: shot('phone-largest-results') });
      }
      if (thing.id === 'marriages') {
        await page.getByRole('button', { name: 'Open the packets' }).tap();
        for (const nr of ['first', 'second', 'third']) await page.getByRole('button', { name: `Open the ${nr} packet` }).tap();
        await page.getByRole('button', { name: 'Lay them side by side' }).tap();
        check(await fits(page), `${name}: the packets fit`);
      }
    }
    await page.context().close();
  }));
}

const part = Math.ceil(things.length / 4);
const figures = LEVELS.flatMap((level) => level.placed.filter((m) => m.thing.kind !== 'door').map((mark) => ({ level, mark })));
const results = await Promise.allSettled([walkThrough(), boatAndPackets(), goDown(), lieDown(), goUp(), titles(), findBack(), phone(), onThePath(), lakeAndLife(), listenIn(), otherwise(), largest(), ...[0, 1, 2, 3].map((i) => visitEverything(things.slice(i * part, (i + 1) * part))),
  ...[0, 1, 2].map((i) => visitFigures(figures.filter((_, n) => n % 3 === i)))]);
for (const r of results) if (r.status === 'rejected') problems.push(String(r.reason));
await browser.close();
if (problems.length) { console.error(`Playthrough found problems:\n${problems.map((p) => `  - ${p}`).join('\n')}`); process.exit(1); }
console.log(`Playthrough passed: ${things.length + figures.length} things visited, word test and packets completed, the boat taken both ways, all three dreams entered and left both ways, pages found back on the map and in his life, something found on the path, five shapes of screen, phone and largest text checked, sound heard and silenced, keys changed.`);
