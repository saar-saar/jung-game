import type { Entry, Life, Paragraph, Sources } from './content-types.ts';

export const MAX_QUOTE_WORDS = 40;
export const MAX_UNKNOWN_WORDS = 30;
const GRADES = ['documented', 'account', 'disputed', 'idea'];

/** Direct quotations are written in curly double quotes, and nothing else is. */
export function quotesIn(text: string): string[] {
  return [...text.matchAll(/“([^”]+)”/g)].map((m) => m[1]);
}

/** Returns every breach of the sourcing rules (docs/SOURCING.md). Empty means the content may ship. */
export function findProblems(entries: Entry[], sources: Sources, life?: Life): string[] {
  const out: string[] = [];
  const seen = new Set<string>();

  for (const [id, s] of Object.entries(sources)) {
    for (const key of ['author', 'title', 'detail', 'url', 'where', 'checked', 'checkedOn'] as const) {
      if (!s[key]) out.push(`source ${id}: missing "${key}"`);
    }
    if (s.url && !s.url.startsWith('https://')) out.push(`source ${id}: link must be https`);
  }

  const paragraph = (where: string, p: Paragraph) => {
    if (!p.cites?.length) out.push(`${where}: no source`);
    for (const c of p.cites ?? []) {
      const s = sources[c.s];
      if (!s) { out.push(`${where}: unknown source "${c.s}"`); continue; }
      if (!c.at?.trim()) out.push(`${where}: "${c.s}" has no location`);
      if (s.checked === 'unopened') out.push(`${where}: "${c.s}" has not been opened`);
    }
    for (const q of quotesIn(p.text)) {
      const words = q.split(/\s+/).length;
      if (words > MAX_QUOTE_WORDS) out.push(`${where}: quotation of ${words} words (limit ${MAX_QUOTE_WORDS})`);
      if (!p.cites?.some((c) => sources[c.s]?.textUrl || sources[c.s]?.print)) {
        out.push(`${where}: quotes a source known only by its abstract: “${q.slice(0, 40)}”`);
      }
    }
    if (/"/.test(p.text)) out.push(`${where}: straight quotation mark; use “ ” for quotations`);
  };

  for (const e of entries) {
    if (seen.has(e.id)) out.push(`${e.id}: duplicate id`);
    seen.add(e.id);
    if (!GRADES.includes(e.grade)) out.push(`${e.id}: no evidence mark`);
    if (!e.body?.length) out.push(`${e.id}: empty`);
    e.body?.forEach((p, i) => paragraph(`${e.id}, paragraph ${i + 1}`, p));
    if (e.since) paragraph(`${e.id}, since`, e.since);
    if (e.grade === 'idea' && !e.since) out.push(`${e.id}: an idea needs a line on how it has fared`);
    if (e.unknown !== undefined) {
      if (!/^\p{Ll}.*\.$/u.test(e.unknown)) out.push(`${e.id}: what we don’t know follows a colon, so it starts small and ends with a full stop`);
      if (e.unknown.split(/\s+/).length > MAX_UNKNOWN_WORDS) out.push(`${e.id}: what we don’t know should fit in a line or two`);
      if (/["“”]/.test(e.unknown)) out.push(`${e.id}: what we don’t know has no source, so it can’t quote`);
    }
    if (e.between && e.when?.length !== 2) out.push(`${e.id}: “between” needs two years`);
    // Pages about the same undated event share their years, so one of them may do the explaining.
    const kin = e.between ? entries.filter((k) => k.between && String(k.when) === String(e.when)) : [e];
    const known = `${e.title} ` + kin.flatMap((k) => [...(k.body ?? []), ...(k.since ? [k.since] : [])])
      .flatMap((p) => [p.text, ...(p.cites ?? []).flatMap((c) => [c.at, String(sources[c.s]?.year)])]).join(' ');
    if (!e.when?.length) out.push(`${e.id}: no year`);
    for (const y of e.when ?? []) if (!known.includes(String(y))) out.push(`${e.id}: ${y} is neither in the text nor the year of a source`);
    if (!e.question?.trim()) out.push(`${e.id}: no question`);
    if (!e.further?.length) out.push(`${e.id}: no further reading`);
    for (const f of e.further ?? []) if (!sources[f.s]) out.push(`${e.id}: unknown further reading "${f.s}"`);
  }
  if (life) paragraph('name', life.name);
  life?.chapters.forEach((c, i) => {
    c.body.forEach((p) => paragraph(`life, ${c.id}`, p));
    if (i && c.from <= life.chapters[i - 1].from) out.push(`life, ${c.id}: out of order`);
  });
  for (const [id, place] of Object.entries(life?.places ?? {})) paragraph(`place ${id}`, place.body);
  return out;
}
