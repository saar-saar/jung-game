/** Downloads each quotable source and confirms every quotation is really in it. Needs the network. */
import { quotesIn } from '../src/content-rules.ts';
import type { Paragraph } from '../src/content-types.ts';
import { entries, sources } from './load-content.ts';

/** Letters and digits only, so scanning noise, hyphenation and italics marks don't matter. */
const flat = (s: string) =>
  s.replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;|&#\d+;/gi, ' ').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '');

const wanted = new Map<string, { where: string; quote: string }[]>();
const jobs: { where: string; quote: string; ids: string[] }[] = [];
for (const e of entries) {
  const paras: [string, Paragraph][] = e.body.map((p, i) => [`${e.id} ¶${i + 1}`, p]);
  if (e.since) paras.push([`${e.id} since`, e.since]);
  for (const [where, p] of paras) {
    for (const quote of quotesIn(p.text)) {
      const ids = p.cites.map((c) => c.s).filter((id) => sources[id].textUrl);
      jobs.push({ where, quote, ids });
      ids.forEach((id) => wanted.set(id, []));
    }
  }
}
const texts = new Map(
  await Promise.all(
    [...wanted.keys()].map(async (id): Promise<[string, string]> => {
      const res = await fetch(sources[id].textUrl!, { signal: AbortSignal.timeout(50_000) });
      if (!res.ok) throw new Error(`${id}: HTTP ${res.status}`);
      return [id, flat(await res.text())];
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
