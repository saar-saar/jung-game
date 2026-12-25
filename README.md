# Seeweg

A walkable world about the life and above all the work of C. G. Jung, from laboratory science to the mystical. You wander; there is nothing to win. Each page lists where it comes from, and carries a mark that shows what kind of claim it is.

In German a *Seeweg* is the way by sea, and a *See* is also a lake. Here it’s the path along Lake Zurich, and the way down into the dreams.

**Playable now:** the Burghölzli in Zurich, with a word-association test you can take yourself and a bed that leads into a house Jung said he dreamt; Küsnacht, with a descent under the boathouse; and Bollingen, with three packets of marriages drawn by lot, to set beside Jung’s astrological experiment, and a third dream that you won’t find by looking for a door. A path along the lake joins them, and a boat. Outside, something sometimes lies on your path, purely by chance; you say whether it means anything, and the game does the sums. The waking world is seen from above in four Game Boy shades, the three dreams from the side in the sixteen colours of an EGA screen.
**Sound and settings:** a piece of music for each place, water, birds, a fire and footsteps, all worked out in code while you play. You can set the volumes, the text size, the amount of movement and your own keys.
**Play it:** https://saar-saar.github.io/jung-game/. Every push to `main` is checked, built and put online by `.github/workflows/pages.yml`.

## Run it

```bash
npm install
```
```bash
npm run dev
```

`npm run build` puts the whole game in one file, `dist/index.html`. It opens straight from disk and makes no network calls. The picture beside it, `share.png`, is what people see when somebody shares the link.

Walk with the arrow keys or WASD, look with Space or Enter, open the map with M and the notebook with N. The map shows every room with numbered spots, filled in once you’ve read them, and searches everything you’ve read. It also lays everything out along Jung’s life, year by year. The three dreams are question marks until you’ve found them. There, Space jumps, Enter looks and Escape wakes you up. Every key except Escape can be changed under the settings button, top right. On a phone there is a cross with buttons beside it, held upright or sideways.

## Check it

| Command | What it does |
|---|---|
| `npm run check` | Sourcing rules, types and unit tests. Includes a search through every position in all three dreams: everything can be reached and there is nowhere you can get stuck. |
| `npm run check:quotes` | Downloads the sources and confirms every quotation word for word. Needs the network and `pdftotext`. Two sources only open for people, and one is a book on paper. Save them in `texts/` yourself, as `jones2007.pdf`, `eaton2026.txt` and `mdr1963.txt`; git ignores that folder. |
| `npm run build` then `npm run test:play` | Plays the built game in a browser (needs Playwright) and saves screenshots in `shots/`. |
| `npm run listen` | Renders the music and every other sound to `shots/sound/`, measures how loud they are, and complains about anything silent, broken or too loud (needs Playwright). |

## Where things are

- `content/`: all writing and the source list. Edit here to change what the game says. `life.json` holds the chapters of Jung’s life and a line on each place; every page has a year (`when`) and finds its own way into them.
- `src/chance.ts` and `src/association.ts`: the arithmetic behind the two things you can try yourself. Their screens are in `src/ui/`.
- `src/world/`: the maps, drawn in text characters. `places.ts` lists the places, `levels.ts` the three levels seen from the side: `descent.ts` under the boathouse, `dream.ts`, the house, and `hall.ts`, his father’s house and the council hall. What a level is made of stands in `level.ts`.
- `src/art/`: tiles, characters, the four evidence marks, in `below.ts` everything drawn in the dreams, in `lake.ts` the two big drawings on the map, one lying and one standing, and in `plans.ts` the small ones.
- `src/world/rooms.ts` and `src/search.ts`: what the map lists, and how it finds things back. Both follow from the maps and the content, so new entries appear by themselves. A new place also needs a spot on the lake in both drawings (`lake.ts`).
- `src/life.ts` works out what belongs to which year. `src/strays.ts` is chance: what can lie on the path, and the draw.
- `src/modes/`: walking (`topdown.ts`), and running, jumping and climbing (`sideview.ts`, with the physics in `body.ts`). What it looks like to go down into a dream is in `going.ts`, or for the third one in `topdown.ts` itself.
- `src/sound/`: `music.ts` holds the six pieces, written as steps of a scale; `synth.ts` is the instrument; `sound.ts` decides what plays when. Which piece belongs to a place (`tune`) and what you hear around you (`air`) stand with the maps.
- `src/engine/settings.ts` and `src/ui/settings.ts`: the settings, and their page.
- `docs/SOURCING.md`: the rules for what may go in.
- `docs/PRINT-CHECKS.md`: what still has to be checked by hand, and what was left out because of it.
