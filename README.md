# Seeweg

A walkable world about the life and above all the work of C. G. Jung, from laboratory science to the mystical. You wander; there is nothing to win. Every claim has a source you can open, and a mark that shows what kind of claim it is.

"Seeweg" (lake path) is a working title.

**Playable now:** the Burghölzli in Zurich, with a word-association test you can take yourself; the shore path; and Küsnacht, with a descent under the boathouse. The waking world is seen from above in four Game Boy shades, the descent from the side in the sixteen colours of an EGA screen.
**Planned:** Bollingen, a boat, sound.

## Run it

```bash
npm install
```
```bash
npm run dev
```

`npm run build` writes a single file, `dist/index.html`. It opens straight from disk and makes no network calls.

Walk with the arrow keys or WASD, look with Space or Enter, open the notebook with N. In the descent, Space jumps, Enter looks and Escape wakes you up. On a phone there is a cross with buttons beside it.

## Check it

| Command | What it does |
|---|---|
| `npm run check` | Sourcing rules, types and unit tests. Includes a search through every position in the descent: everything can be reached and there is nowhere you can get stuck. |
| `npm run check:quotes` | Downloads the sources and confirms every quotation word for word. Needs the network and `pdftotext`. |
| `npm run build` then `npm run test:play` | Plays the built game in a browser (needs Playwright) and saves screenshots in `shots/`. |

## Where things are

- `content/`: all writing and the source list. Edit here to change what the game says.
- `src/world/`: the maps, drawn in text characters. `places.ts` lists the places, `descent.ts` is the level below.
- `src/art/`: tiles, characters, the four evidence marks, and in `below.ts` everything drawn in the descent.
- `src/modes/`: walking (`topdown.ts`), and running, jumping and climbing (`sideview.ts`, with the physics in `body.ts`).
- `docs/SOURCING.md`: the rules for what may go in.
- `docs/PRINT-CHECKS.md`: what still has to be checked by hand, and what was left out because of it.
