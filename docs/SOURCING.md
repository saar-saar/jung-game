# Sourcing rules

`npm run check:content` enforces the rules marked with ●. A build stops if one is broken.

1. ● Every paragraph names its source and the place in it (chapter, page or note).
2. ● Every entry carries one of four marks.
   - **Documented**: there is a record, or research based on records.
   - **Jung's own account**: he says so. We checked that he said it, not that it happened that way.
   - **Disputed**: people who have studied it disagree.
   - **Jung's idea**: a theory. ● It must also say how the idea has fared since.
3. The text never turns a report into a fact. "By his account", "in his telling". The same goes for an interpretation: whoever reads it that way is named beside it. Words like closest, most important, really and for the first time are nearly always somebody’s reading.
4. Real people never speak invented lines. They are quoted or paraphrased with a source. Only fictional, unnamed characters talk, and they never state facts about Jung, the hospital or psychology.
5. ● Each source records how it was read:
   - `passages`: the cited passages were read in the source itself. This does not mean the whole book was read.
   - `abstract`: only the abstract or summary was read. ● It may be paraphrased, never quoted, and only for what the abstract itself says. Read the whole text if it can be had: an abstract can mislead by what it leaves out.
   - `unopened`: may not be cited. It may be listed under further reading, where the game says that it was not opened.

   `access` says whether a reader can open the source for free. It comes from OpenAlex, or from the page itself.
6. ● Quotations are 40 words at most and written in “curly” quotation marks, which are used for nothing else. `npm run check:quotes` compares them with the source. For a scanned book, `textUrl` lists the addresses of the pages quoted. A text we could only read in German or Dutch is quoted in that language, with our own English beside it, outside the quotation marks. Where `byHand` is set, the site turns programs away, and the check only reads a copy you saved in `texts/`. `print` is for a book we read on paper: the check needs the pages there too, scanned or photographed and turned into text by a program, not typed over from the game.
7. *Memories, Dreams, Reflections* never counts as independent confirmation of something Jung said elsewhere. Aniela Jaffé compiled and edited it.
8. A quotation taken from an article that quotes it is cited to that article. `docs/PRINT-CHECKS.md` lists them.
9. Wikipedia is a signpost to sources, never a source.
10. ● Every page says when it was: one year, or a first and a last. Each of those years must stand in the title, the text or the place cited, or be the year of a source the page cites. That way no date gets in on its own. The year is that of what the page is about. For a dream or a memory that is the year it belongs to, not the year in which Jung told it. If nobody knows the year, `between` says so: the page then shows “1938–1951?”, and one of the pages with those two years has to explain them.
11. ● Where something definite is missing, a page may say so in one line, `unknown`: “What we don’t know: where this stone stands.” It has no source, so it quotes nothing and claims nothing about Jung. It isn’t for sources we have read only in part; the list of sources says that already. A test keeps it to one page in five, because a warning on every page is read on none.
12. ● `content/life.json` follows the same rules. It holds the chapters of his life and a line on each place, and every one of them names its source. Its dates come from research first. Where only the page of the International Association for Analytical Psychology has them, that page is named; it carries no date and no author.

## The second reading

On 24 December 2026 all 240 cited paragraphs were read again next to their sources: 226 on the pages and 14 in `content/life.json`. The notes under further reading, the questions, the lines in the game and the page about the game were read as well. Where a source is known only by its abstract, the paragraph was read next to the abstract, so that check goes no deeper than the abstract does. Of the 226 paragraphs, 40 rest on abstracts alone. Every source with a DOI was compared with OpenAlex: authors, title, year, volume, pages, and whether it had been retracted. None had been.

Some twenty places said more than their source, or something slightly different. The kinds of slip to look for next time:

- a word that makes the claim stronger (“most analysts” for one panel, “that is how” for one way among several)
- one author's view told as a fact, or one side of a disagreement left out
- a date or a silence rounded off (White went on writing; it was Jung who stopped)
- a page number that stops one page too early
- “nothing we have read says so”. Look in all the sources, not only in the one the paragraph cites. The page on Siegfried said this of the link with Sabina Spielrein, while Saban, p. 174, discusses it. The second reading missed that, because it laid each paragraph beside its own source only.

The pages on the shadow, the anima and the archetypes came later and were read a second time on the same day, 14 paragraphs in all. Quotations, years and page numbers held. In nine places the text said more or less than its source. New kinds of slip:

- a condition dropped (“very moral people are hard to live with”; Jung says it of those who don’t know their shadow)
- a harsh view made kinder than it was (Jung’s animus doesn’t just want to be right, it insists on the last word)
- two things run together because they share a word (the shadow in the dream is Jung’s second personality, not yet the shadow of his theory)
- a study’s average reported without the cases that went the other way

Then some thirty pages were rewritten for balance (see For and against) and four were added. Those paragraphs were read next to their sources before they went in. Two more kinds of slip:

- an anecdote told better than the source tells it (McDougall was given wine until he was a little drunk; that another man came out then was ours)
- someone's reading told in our own voice. A reader of “Whose skulls?” caught “the man he’d been closest to”, which is Saban's phrase about Freud. All paragraphs that rest on other people's articles without naming one of them were then gone through, 101 of them, and seven more were put right
- a page that rests on one article. “Whose skulls?” now has Freud's own book in it, and four readings instead of one
- a source that is kinder in our summary than in itself (Toni Wolff was said to have been at his side for forty years; the source says about thirty, and that he drew back)

## For and against

Readers who tested the game found it carefully balanced, but only for someone who takes a strictly materialist view, and unkind to Jung in places. They were right, and counting showed why. Of the 20 pages on an idea of his, one ended with something in his favour. One Jungian critic, Mark Saban, was cited on 15 of the 80 pages and had the last word on nine. One review, Roesler 2012, closed five pages with the same objection. Rule 2 asks how an idea has fared, and we had gone looking for objections. Critics are also easier to read for free than Jung is. So:

- Look for what has held up as actively as for what has been refuted. If the search finds nothing, that is a result too; say so once.
- An objection is made in full on one page. Other pages point there.
- A critic has to earn a place like any other source. Say who it is, and don't let one of them close page after page. Someone we know only by an abstract doesn't get the last word if there is a source we have read.
- The same goes for praise. A small study, a study without a control group or a study by someone with a stake in the outcome is reported with that said.
- What can be counted is measured by counting. What can't, such as what a dream or a coincidence means to someone, isn't dismissed for want of a number. Say what people have done with it.
- In our own voice we don't mock, wink or catch anyone out. If a date in the memoir is wrong, the page gives the right one and moves on.
- Taking something out can be as unfair as putting it in. When a hard page is rewritten, check that what was hard about it is still there. The pages on 1933 and 1934, on page 434 and on Sabina Spielrein were not softened. In one of them something in his favour was missing, that he was strongly against Nazi Germany during the war (Schoenl 2014), and that was added.

By our own count, eleven of the 21 pages on an idea now end with something that held up or that people still use. The others end on an open question or an objection.

## Religion

The Bible and the Quran are holy to many of the people who will read this. So, in our own voice:

- Scripture is never a curiosity, a tale or “just a book”. We say what it says, chapter and verse, and leave the marvelling to the reader.
- What Jung, or a critic, thinks about God or a faith is said to be his, in the same sentence where it could be mistaken for ours. That goes for titles too: a sharp phrase of someone else’s stays in quotation marks, on the page.
- Praying and kneeling are never treated as empty, or as something that modern people have outgrown.
- We link to a translation that doesn’t argue with the text. The Quran was first linked in Rodwell’s English of 1861. The introduction to that edition accuses the Prophet of “deliberate invention”, and the suras stand in another order, so it was replaced.

## Chance

Outdoors something sometimes lies on the visitor's path (`src/strays.ts`). A coin decides whether, and lots decide what and where. The draw never looks at what has been read, and the lines never hint at a page. If either changes, the sums the game shows afterwards are untrue. The twelve things and their lines are ours. What Jung and his critics say about coincidence stands on the pages, with sources.

## Copyright

Jung died in 1961. Swiss protection runs for 70 years after the author's death, so through 31 December 2031. Project Gutenberg's "public domain" label covers the United States only. So: paraphrase by default, quote briefly and only what the text discusses, link to the rest. The word test uses 24 of Jung's 100 words, not the full list. No images from the *Red Book* and no imitation of its plates. The figures in the descent are ones Jung described; how they look is our own invention, and the game says so.

The Foundation of the Works of C.G. Jung states that it holds all copyright in his works. The literary agency Paul & Peter Fritz AG in Zurich handles requests.

*Memories, Dreams, Reflections* is a case of its own, and 2031 is not the date for it. Aniela Jaffé put the book together and died in 1991; if she counts as an author, protection runs longer. The English translation has rights of its own as well. The 2019 paperback names Random House, Inc. (1961, 1962, 1963) as the owner. For this book we keep to stricter limits:

- We tell what happened in our own words and in our own order. No run of five words or more is the same as in the book, unless it stands in quotation marks. We compared the pages that cite it with the text on 24 December 2026.
- Reading the book itself instead of an article about it changes nothing in what we may use. It only makes us less likely to get it wrong.
- The photographs of the pages and the text read from them are not in this repository.

### The right to quote

Read on 24 December 2026. This is our own reading, not legal advice.

**Switzerland**, Copyright Act, article 25: published works may be quoted if the quotation serves as an explanation, a reference or an illustration, and if its extent is justified by that purpose. It must be marked as a quotation, with its source, and with the author if the source names one.

**European Union**, Directive 2001/29, article 5(3)(d): quotations “for purposes such as criticism or review” from a work lawfully made available, with source and author unless that is impossible, in keeping with fair practice and no longer than the purpose requires. The Court of Justice (Spiegel Online, C-516/17) adds that there must be a direct and close link between the quotation and one's own thoughts, and that the quotation stays secondary to them. Member states have their own wording.

What that comes to here:

- Every quotation stands in a paragraph that discusses it, in quotation marks, with author, title and place one click away.
- None is longer than 40 words. Together they are 1759 of the 18,406 words on the pages, about one in ten. The book quoted most is *Collected Papers on Analytical Psychology*: 336 words in 30 quotations.
- *Psychology and Religion* (1938) and *The Integration of the Personality* (1939) are quoted from scans that libraries put on the Internet Archive. The first is marked there as in the public domain, the second carries no such mark. We treat both as protected.
- Only published texts are quoted. The *Red Book* is quoted only by way of articles that quote it.

Where the rules leave room for argument:

- “March 1917” is almost half quotation, 47 words of 99. It is short and it does discuss them, but it is the page to shorten first if anyone objects.
- The word test uses 24 of the 100 words on Jung's list. The visitor answers them, so this is use and not quotation, and article 25 doesn't cover it. Single words are nobody's property; the choice and the order of a list may be. We think a quarter of a list, for a test like his, is a small risk, and it is one.
- The dreams are more than quotation: the visitor walks through them. What someone reports as having happened is free to retell, and a dream told as fact should come under that. But nobody else saw it, and the telling is his. We know of no European ruling on a dream. The nearest case we found is Dutch: Amsterdam Court of Appeal, 24 January 2017, ECLI:NL:GHAMS:2017:207, on a television series and a lawyer’s book about his own life. The claim failed, because composition, storyline, way of telling, language and order of events differed. We read summaries of it, not the ruling. We think the risk is small, and it is one.
- That goes most of all for A stair too many. The Bible in fish skin, the narrow stair, the stair to the little door and the millimetre are known from the memoir only. So: the hall is drawn after Havell’s guide, the fish comes from the Quran and the letter from the Bible; the two psychiatrists, the crypt and the haunted shed aren’t in the level; the pages don’t follow the order of the dream; and only two short quotations come from the book, both from Jung’s explanation and none from the dream. Five of the eleven pages are about what others found or think.
- Elsewhere other rules apply. In the United States that is fair use, which we didn’t look into.
