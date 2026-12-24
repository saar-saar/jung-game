import type { Place } from './types.ts';

/** The path along the lake. It joins the places; more of it opens as more places are built. */
export const shore: Place = {
  id: 'shore',
  name: 'The shore path',
  palette: ['#16303a', '#46707c', '#98bdb9', '#e5eedc'],
  start: { map: 'shore', x: 3, y: 5, facing: 'right' },
  front: { map: 'shore', at: [24, 5] },
  maps: [
    {
      id: 'shore',
      name: 'The shore path',
      rows: [
        '###z################################################',
        '#..=....T...,......T..........,...T.......,...T....#',
        '#..=..,.........,.......T.............,............#',
        '#.T=.......T..........,......T....,......T....,..T.#',
        '#..=..,...........,...........h.............q......#',
        '#..================================================k',
        '#,........,......T.....==......,.....=.............#',
        '#..T..........,........==............=...,...T.....#',
        '#ZZZZZZZZZZZZZZZZZ..,..==..ZZZZZZZZZZ=ZZZZZZZZZZ.,.#',
        '~~~~~~~~?ZZZZZZZZZZZZZZZZZZZZZ?~~~~~~J~~~~~~~~ZZZZZ~',
        '~~~~~~~~~~~?ZZZZ1ZZZZZZZ?~~~~~~~~~~~~J~~~~~~~~~~~~~~',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~a~~~~C~~~~~~~~~',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      ],
      marks: {
        z: { tile: 'I', thing: { kind: 'door', map: 'grounds', mark: 'z', facing: 'up' } },
        k: { tile: 'I', thing: { kind: 'door', map: 'garden', mark: 'k', facing: 'right' } },
        h: { tile: 'n', thing: { kind: 'say', lines: ['A bench. The far shore is hidden this morning, and nobody seems to miss it.', 'What are you sure is still there although you can’t see it?'] } },
        q: { tile: 'P', thing: { kind: 'say', lines: ['Küsnacht, straight on. The Burghölzli, back the way you came.', 'Whoever painted the sign left the third arm blank.'] } },
        a: {
          tile: 'J',
          thing: {
            kind: 'person', name: 'Angler', facing: 'down', look: { hair: 1, coat: 1, legs: 0, hat: true },
            lines: ['Nothing yet.', 'I used to think it was about the fish.', 'You feel a tug, you pull, and half the time it’s the bottom of the lake.'],
          },
        },
        1: {
          tile: 'Z',
          thing: {
            kind: 'person', name: 'Girl with pebbles', facing: 'down', look: { hair: 2, coat: 2, legs: 1 },
            lines: ['This one’s a king. This one’s a dog. This one hasn’t told me yet.', 'You can have one, but you have to let it choose.'],
          },
        },
      },
    },
  ],
};
