/** Shape of everything in /content. The rules themselves live in src/content-rules.ts. */
export type Checked = 'passages' | 'abstract' | 'unopened';
export type Grade = 'documented' | 'account' | 'disputed' | 'idea';

export type Action = 'test' | 'chance' | 'finds';

export interface Source {
  author: string;
  /** A shorter name, for authors that aren't people. */
  short?: string;
  title: string;
  detail: string;
  year: number;
  url: string;
  where: string;
  /** What a reader without a library card finds behind the link. Left out where we couldn't tell. */
  access?: 'free' | 'paid';
  /** Plain text used by scripts/check-quotes.ts, or one address per page. Required before a source may be quoted. */
  textUrl?: string | string[];
  /** The site turns programs away. The quote check never downloads this one; it needs your own copy in texts/. */
  byHand?: true;
  /** A book we read on paper. Nothing can be downloaded; the quote check needs the text of the pages in texts/. */
  print?: true;
  checked: Checked;
  checkedOn: string;
}
export interface Cite { s: string; at: string }
export interface Paragraph { text: string; cites: Cite[] }
export interface Entry {
  id: string;
  title: string;
  grade: Grade;
  /** The year it is about, or the first and the last. It has to be in the text, or be the year of a source. */
  when: [number] | [number, number];
  /** Nobody knows the year. It lies somewhere between the two in "when", and a page with the same two says why. */
  between?: true;
  /** Something to try: the word test, the marriage packets, or what chance has put on the path. */
  action?: Action;
  body: Paragraph[];
  /** How the idea or claim has fared since. Required for grade "idea". */
  since?: Paragraph;
  /** What we couldn't find out, in a line that follows "What we don’t know:". Only where there is something definite to say. */
  unknown?: string;
  question: string;
  further: { s: string; note: string }[];
}
export type Sources = Record<string, Source>;

/** content/life.json: Jung's life in chapters, and what each place in the game was to him. */
export interface Chapter {
  id: string;
  /** Its first year. It lasts until the next chapter begins. */
  from: number;
  title: string;
  /** What he was doing then, in one sentence. Stands on every page that belongs here. */
  then: string;
  body: Paragraph[];
}
export interface Spot { what?: string; years?: string; body: Paragraph }
export interface Life { /** What the name of the game means. */ name: Paragraph; chapters: Chapter[]; end: number; places: Record<string, Spot> }
