import { Pixels } from './pixels.ts';

/** The twelve things that chance can put on the path. "o" is dark, "x" light, "y" and "z" in between. A light edge keeps them visible on grass, sand and paving. */
const DRAWN: Record<string, string[]> = {
  beetle: ['..o......o..', '...o.oo.o...', '.o..oyyo..o.', '..ooyyyyoo..', '...oyxoyo...', '.oooyxoyooo.', '...oyxoyo...', '..ooyyoyoo..', '.o..oooo..o.'],
  key: ['..oooo......', '.oyyyyo.....', 'oyo..oyo....', 'oyo..oyooooo', 'oyo..oyyyyyo', '.oyyyyoooyoy', '..oooo..o.o.'],
  fish: ['....oooo....', '..ooxxxxoo.o', '.oxxyxyxxooo', 'oxoxxyxyxxyo', '.oxxyxyxxooo', '..ooxxxxoo.o', '....oooo....'],
  bone: ['.........oo.', '........oxxo', '.......ooxxo', '......oxxxo.', '.....oxxxo..', '...ooxxoo...', '..oxxxo.....', '.oxxoo......', 'oxxo........', '.oo.........'],
  snake: ['.ooo....ooo.', 'oxyxo..oxyxo', 'oyo.o.oyo.oy', 'oxo...oxo.ox', 'oyo...oyo.oo', '.oxo.oxo....', '..oyxyo.....', '...ooo......'],
  watch: ['....oo......', '...oyyo.....', '....oo......', '..oooooo....', '.oxxxxxxo...', 'oxxxoxxxxo..', 'oxxxoxxxxo..', 'oxxxooooxo..', 'oxxxxxxxxo..', '.oxxxxxxo...', '..oooooo....'],
  mask: ['.oooooooooo.', 'oxxxxxxxxxxo', 'oxoooxxoooxo', 'oxoyoxxoyoxo', 'oxxxxxxxxxxo', '.oxxxooxxxo.', '.oxoxxxxoxo.', '..oxooooxo..', '...oooooo...'],
  boat: ['.....o......', '.....o......', '.....o......', '.....o......', '.....o......', 'oooooooooooo', 'oyyyyyyyyyyo', '.oxxxxxxxxo.', '..oooooooo..'],
  knife: ['..........oo', '.......ooxxo', '....ooxxxxo.', '..ooxxxxoo..', '.oxxxooo....', 'ooooooooooo.', 'oyyyyzyyyyyo', 'oyyyyyyyyyyo', '.oooooooooo.'],
  mirror: ['..ooooo.....', '.oxxxxxo....', 'oxxxyxxxo...', 'oxxyxxyxo...', 'oxyxxyxoo...', 'oxxxyxo.....', '.oxxoo......', '..oyo.......', '..oyo.......', '..oyo.......', '..ooo.......'],
  ring: ['...ooooo....', '..oyyyyyo...', '.oyoooooyo..', 'oyo.....oyo.', 'oyo.....oyo.', 'oyo.....oyo.', '.oyoooooyo..', '..oyyyxyo...', '...ooooo....'],
  shoe: ['..oooo......', '..oyyo......', '..oyyxo.....', '..oyyyxo....', '..oyyyyxoo..', '..oyyyyyyyo.', '.oyyyyyyyyyo', '.ooooooooooo', '.oo.........'],
};

export const strayIds = Object.keys(DRAWN);
export function drawStray(id: string): Pixels {
  const rows = DRAWN[id];
  const [ox, oy] = [Math.floor((16 - rows[0].length) / 2), Math.floor((16 - rows.length) / 2)];
  const thing = new Pixels().stamp(rows, { o: 0, x: 3, y: 2, z: 1 }, ox, oy);
  const p = new Pixels();
  thing.data.forEach((c, i) => {
    if (c < 0) return;
    const [x, y] = [i % 16, Math.floor(i / 16)];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) p.set(x + dx, y + dy, 3);
  });
  return p.over(thing);
}
