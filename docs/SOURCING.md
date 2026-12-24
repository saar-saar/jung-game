# Sourcing rules

`npm run check:content` enforces the rules marked with ●. A build stops if one is broken.

1. ● Every paragraph names its source and the place in it (chapter, page or note).
2. ● Every entry carries one of four marks.
   - **Documented**: there is a record, or research based on records.
   - **Jung's own account**: he says so. We checked that he said it, not that it happened that way.
   - **Disputed**: people who have studied it disagree.
   - **Jung's idea**: a theory. ● It must also say how the idea has fared since.
3. The text never turns a report into a fact. "By his account", "in his telling".
4. Real people never speak invented lines. They are quoted or paraphrased with a source. Only fictional, unnamed characters talk, and they never state facts about Jung, the hospital or psychology.
5. ● Each source records how it was read:
   - `passages`: the cited passages were read in the source itself. This does not mean the whole book was read.
   - `abstract`: only the abstract or summary was read. ● It may be paraphrased, never quoted, and only for what the abstract itself says. Read the whole text if it can be had: an abstract can mislead by what it leaves out.
   - `unopened`: may not be cited. It may be listed under further reading, where the game says that it was not opened.

   `access` says whether a reader can open the source for free. It comes from OpenAlex, or from the page itself.
6. ● Quotations are 40 words at most and written in “curly” quotation marks, which are used for nothing else. `npm run check:quotes` compares them with the source. For a scanned book, `textUrl` lists the addresses of the pages quoted. A text we could only read in German is quoted in German, with our own English beside it, outside the quotation marks.
7. *Memories, Dreams, Reflections* never counts as independent confirmation of something Jung said elsewhere. Aniela Jaffé compiled and edited it.
8. A quotation taken from an article that quotes it is cited to that article. `docs/PRINT-CHECKS.md` lists them.
9. Wikipedia is a signpost to sources, never a source.
10. ● Every page says when it was: one year, or a first and a last. Each of those years must stand in the title, the text or the place cited, or be the year of a source the page cites. That way no date gets in on its own. The year is that of what the page is about. For a dream or a memory that is the year it belongs to, not the year in which Jung told it.
11. ● `content/life.json` follows the same rules. It holds the chapters of his life and a line on each place, and every one of them names its source. Its dates come from research first. Where only the page of the International Association for Analytical Psychology has them, that page is named; it carries no date and no author.

## Chance

Outdoors something sometimes lies on the visitor's path (`src/strays.ts`). A coin decides whether, and lots decide what and where. The draw never looks at what has been read, and the lines never hint at a page. If either changes, the sums the game shows afterwards are untrue. The twelve things and their lines are ours. What Jung and his critics say about coincidence stands on the pages, with sources.

## Copyright

Jung died in 1961. Swiss protection runs for 70 years after the author's death, so through 31 December 2031. Project Gutenberg's "public domain" label covers the United States only. So: paraphrase by default, quote briefly and only what the text discusses, link to the rest. The word test uses 24 of Jung's 100 words, not the full list. No images from the *Red Book* and no imitation of its plates. The figures in the descent are ones Jung described; how they look is our own invention, and the game says so.

The Foundation of the Works of C.G. Jung states that it holds all copyright in his works. The literary agency Paul & Peter Fritz AG in Zurich handles requests.

Not yet checked: the exact conditions of the right to quote in Swiss and EU law.
