# Seeweg

A walkable, Game Boy-style world about the life and above all the work of C. G. Jung, from laboratory science to the mystical. You wander; there is nothing to win. Every claim has a source you can open, and a mark that shows what kind of claim it is.

"Seeweg" (lake path) is a working title.

**Playable now:** the Burghölzli in Zurich, with a word-association test you can take yourself.
**Planned:** Küsnacht with a side-view descent into the unconscious, then Bollingen, joined by the shore path and a boat.

## Run it

```bash
npm install
```
```bash
npm run dev
```

`npm run build` writes a single file, `dist/index.html`. It opens straight from disk and makes no network calls.

Walk with the arrow keys or WASD, look with Space or Enter, open the notebook with N. On a phone there is a cross and a button.

## Check it

| Command | What it does |
|---|---|
| `npm run check` | Sourcing rules, types and unit tests. Includes proof that everything on the map can be reached. |
| `npm run check:quotes` | Downloads the sources and confirms every quotation word for word. Needs the network. |
| `npm run build` then `npm run test:play` | Plays the built game in a browser (needs Playwright) and saves screenshots in `shots/`. |

## Where things are

- `content/`: all writing and the source list. Edit here to change what the game says.
- `src/world/burgholzli.ts`: the maps, drawn in text characters.
- `src/art/`: tiles, characters and the four evidence marks.
- `docs/SOURCING.md`: the rules for what may go in.
- `docs/PRINT-CHECKS.md`: what still has to be checked by hand, and what was left out because of it.
