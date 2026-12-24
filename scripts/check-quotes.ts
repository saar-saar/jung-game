/**
 * Downloads each quotable source and confirms every quotation is really in it. Needs the network, and pdftotext for PDFs.
 * Texts are kept for a week in node_modules/.cache/sources; delete that folder to fetch them again.
 * Some sites only let people in, and some books are only on paper. Put what you downloaded there yourself in texts/, named after the source: texts/jones2007.pdf.
 * That folder stays on your own computer: git ignores it.
 */
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { quotesIn } from '../src/content-rules.ts';
import type { Paragraph } from '../src/content-types.ts';
import { entries, sources } from './load-content.ts';

/** Letters and digits only, so scanning noise, hyphenation and italics marks don't matter. */
const flat = (s: string) =>
  s.replace(/&[a-z]+;|&#\d+;/gi, ' ').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '');

const cache = new URL('../node_modules/.cache/sources/', import.meta.url);
mkdirSync(cache, { recursive: true });
const WEEK = 7 * 24 * 3600e3;

/** All the text we need of a source. A scanned book has an address for each page; those are fetched one after the other. */
async function readAll(id: string, urls: string | string[]) {
  const own = ['pdf', 'txt'].map((type) => new URL(`../texts/${id}.${type}`, import.meta.url)).find(existsSync);
  if (own) return asText({ bytes: readFileSync(own), type: '' });
  if (sources[id].print) throw new Error('it is a book on paper');
  if (sources[id].byHand) throw new Error('its site turns programs away');
  let text = '';
  for (const url of [urls].flat()) text += `${await read(id, url)}\n`;
  return text;
}

/** The text of a page or PDF. */
async function read(id: string, url: string) {
  const file = new URL(`${id}-${createHash('sha1').update(url).digest('hex').slice(0, 8)}.txt`, cache);
  if (existsSync(file) && Date.now() - statSync(file).mtimeMs < WEEK) return readFileSync(file, 'utf8');
  const get = () => fetch(url, { signal: AbortSignal.timeout(50_000) }).then(async (res) => {
    if (!res.ok) throw new Error(`${id}: HTTP ${res.status}`);
    return { bytes: Buffer.from(await res.arrayBuffer()), type: res.headers.get('content-type') ?? '' };
  });
  const pause = (s: number) => new Promise((go) => { setTimeout(go, s * 1000); });
  const text = asText(await get().catch(() => pause(3).then(get)).catch(() => pause(10).then(get)));
  writeFileSync(file, text);
  return text;
}

function asText({ bytes, type }: { bytes: Buffer; type: string }) {
  if (bytes.subarray(0, 4).toString() !== '%PDF') {
    return /html|xml/.test(type) ? bytes.toString().replace(/<[^>]+>/g, ' ') : bytes.toString();
  }
  const out = spawnSync('pdftotext', ['-', '-'], { input: bytes, maxBuffer: 64e6 });
  if (out.status !== 0) throw new Error(`pdftotext: ${out.error ?? out.stderr}`);
  return out.stdout.toString();
}

const wanted = new Map<string, { where: string; quote: string }[]>();
const jobs: { where: string; quote: string; ids: string[] }[] = [];
for (const e of entries) {
  const paras: [string, Paragraph][] = e.body.map((p, i) => [`${e.id} ¶${i + 1}`, p]);
  if (e.since) paras.push([`${e.id} since`, e.since]);
  for (const [where, p] of paras) {
    for (const quote of quotesIn(p.text)) {
      const ids = p.cites.map((c) => c.s).filter((id) => sources[id].textUrl || sources[id].print);
      jobs.push({ where, quote, ids });
      ids.forEach((id) => wanted.set(id, []));
    }
  }
}
const texts = new Map(
  await Promise.all(
    [...wanted.keys()].map(async (id): Promise<[string, string]> => {
      try {
        return [id, flat(await readAll(id, sources[id].textUrl ?? []))];
      } catch (e) {
        console.log(`Could not download ${id}: ${(e as Error).message}. Quotations from it fail below. Can you open it in a browser, or scan the page? Then save it as texts/${id}.pdf or .txt.`);
        return [id, ''];
      }
    }),
  ),
);
let bad = 0;
for (const { where, quote, ids } of jobs) {
  const hit = ids.find((id) => texts.get(id)!.includes(flat(quote)));
  if (!hit) bad++;
  console.log(`${hit ? 'ok  ' : 'FAIL'} ${where} [${hit ?? ids.join(', ')}] ${quote.slice(0, 70)}`);
}
console.log(`${jobs.length - bad} of ${jobs.length} quotations found word for word.`);
process.exit(bad ? 1 : 0);
