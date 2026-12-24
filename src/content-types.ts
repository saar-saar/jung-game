/** Shape of everything in /content. The rules themselves live in src/content-rules.ts. */
export type Checked = 'passages' | 'abstract' | 'unopened';
export type Grade = 'documented' | 'account' | 'disputed' | 'idea';

export type Action = 'test' | 'chance';

export interface Source {
  author: string;
  title: string;
  detail: string;
  year: number;
  url: string;
  where: string;
  /** What a reader without a library card finds behind the link. Left out where we couldn't tell. */
  access?: 'free' | 'paid';
  /** Plain text used by scripts/check-quotes.ts, or one address per page. Required before a source may be quoted. */
  textUrl?: string | string[];
  checked: Checked;
  checkedOn: string;
}
export interface Cite { s: string; at: string }
export interface Paragraph { text: string; cites: Cite[] }
export interface Entry {
  id: string;
  title: string;
  grade: Grade;
  /** Something to try: the word test, or the marriage packets. */
  action?: Action;
  body: Paragraph[];
  /** How the idea or claim has fared since. Required for grade "idea". */
  since?: Paragraph;
  question: string;
  further: { s: string; note: string }[];
}
export type Sources = Record<string, Source>;
