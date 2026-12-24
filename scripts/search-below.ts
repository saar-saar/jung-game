/**
 * Plays every combination of keys through the real physics, a tenth of a second at a time, and records which
 * squares can be stood on and from which of them the way out can still be reached. A slab in the floor is either shut or
 * open for the whole search.
 */
import { bodyAt, cellOf, step, type Body, type Held } from '../src/modes/body.ts';
import type { Level } from '../src/world/level.ts';

const NONE: Held = { left: false, right: false, up: false, down: false, jump: false };
const MOVES: Partial<Held>[] = [
  {}, { left: true }, { right: true }, { up: true }, { down: true }, { jump: true }, { left: true, jump: true }, { right: true, jump: true },
];
const FRAME = 1 / 120;
export function search(level: Level, open = false) {
  level.open = open;
  const { cellAt, plan: { start } } = level;
  const from = bodyAt(start.x, start.y, start.climbing);
  const wayOut = (b: Body) => level.markAt(...cellOf(b))?.thing.kind === 'door';
  /** Rounded, so that nearly equal moments count as one. */
  const key = (b: Body) => [Math.round(b.x / 5), Math.round(b.y / 5), Math.round(b.vy / 80), Math.sign(Math.round(b.vx / 50)), +b.ground, +b.climbing, +b.jumpWasHeld, +wayOut(b)].join();
  const nearLadder = (b: Body) => { const [x, y] = cellOf(b); return cellAt(x, y) === 'ladder' || cellAt(x, y + 1) === 'ladder'; };
  const states = new Map<string, { body: Body; before: string[] }>([[key(from), { body: from, before: [] }]]);
  const queue = [key(from)];
  const stood = new Set<string>();
  const exits: string[] = [];
  for (let k = queue.pop(); k !== undefined; k = queue.pop()) {
    const { body } = states.get(k)!;
    if (body.ground) stood.add(cellOf(body).join());
    if (wayOut(body)) { exits.push(k); continue; }
    for (const move of MOVES) {
      if ((move.up || move.down) && !nearLadder(body)) continue;
      const next = { ...body };
      const held = { ...NONE, ...move };
      for (let i = 0; i < 12 && !wayOut(next); i++) step(next, held, cellAt, FRAME);
      const nk = key(next);
      const known = states.get(nk);
      if (known) { known.before.push(k); continue; }
      states.set(nk, { body: next, before: [k] });
      queue.push(nk);
    }
  }
  // Walk back from the ways out to find any state that could never leave.
  const free = new Set(exits);
  const back = [...exits];
  for (let k = back.pop(); k !== undefined; k = back.pop()) for (const b of states.get(k)!.before) if (!free.has(b)) { free.add(b); back.push(b); }
  return {
    states: states.size,
    stood,
    ways: new Set(exits.map((k) => cellOf(states.get(k)!.body).join())),
    trapped: [...states.keys()].filter((k) => !free.has(k)).map((k) => cellOf(states.get(k)!.body).join()),
    outOfBounds: [...states.values()].filter(({ body }) => body.y > level.rows.length * 16 || body.x < 0).length,
  };
}
