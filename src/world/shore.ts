import type { Place } from './types.ts';

/** The path along the lake. It joins the places. From the jetty a boat goes straight to Bollingen and back. */
export const shore: Place = {
  id: 'shore',
  name: 'The shore path',
  palette: ['#16303a', '#46707c', '#98bdb9', '#e5eedc'],
  tune: 'path',
  start: { map: 'shore', x: 3, y: 5, facing: 'right' },
  front: { map: 'shore', at: [24, 5] },
  maps: [
    {
      id: 'shore',
      name: 'Along the lower lake',
      outside: true,
      air: ['water', 'birds'],
      rows: [
        '###z################################################',
        '#..=....T...,......T..........,...T.......,...T....#',
        '#..=..,.........,.......T.............,............#',
        '#.T=.......T..........,......T....,......T....,..T.#',
        '#..=..,...........,...........h.............q......#',
        '#..================================================k',
        '#,........,......T.....==......,.....=.............#',
        '#..T..........,........==............=...,...T.....#',
        '#ZZZZZZZZZZZZZZZZZ..,..==..ZZZZZZZZZZ=ZZ2ZZZZZZZ.,.#',
        '~~~~~~~~?ZZZZZZZZZZZZZZZZZZZZZ?~~~~~~J~~~~~~~~ZZZZZ~',
        '~~~~~~~~~~~?ZZZZ1ZZZZZZZ?~~~~~~~~~~~yJ~~~~~~~~~~~~~~',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~a~~~~C~~~~~~~~~',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      ],
      marks: {
        z: { tile: 'I', thing: { kind: 'door', map: 'grounds', mark: 'z', facing: 'up' } },
        k: { tile: 'I', thing: { kind: 'door', map: 'garden', mark: 'k', facing: 'right' } },
        h: { tile: 'n', thing: { kind: 'say', lines: ['A bench. The far shore is hidden this morning, and nobody seems to miss it.', 'What are you sure is still there although you can’t see it?'] } },
        q: { tile: 'P', thing: { kind: 'say', lines: ['Küsnacht, straight on. The Burghölzli, back the way you came.', 'Bollingen, further than you’d think. Somebody has added in pencil: or take the boat.'] } },
        y: { tile: '∪', thing: { kind: 'door', map: 'tower', mark: 'y', facing: 'right' } },
        a: {
          tile: 'J',
          thing: {
            kind: 'person', name: 'Angler', facing: 'down', look: { hair: 1, coat: 1, legs: 0, hat: true },
            lines: ['Nothing yet.', 'I used to think it was about the fish.', 'You feel a tug, you pull, and half the time it’s the bottom of the lake.', 'The boat’s not mine. Get in, if you like. It only knows the one way.'],
          },
        },
        2: { tile: '⋈', thing: { kind: 'entry', id: 'anima' } },
        1: {
          tile: 'Z',
          thing: {
            kind: 'person', name: 'Girl with pebbles', facing: 'down', look: { hair: 2, coat: 2, legs: 1 },
            lines: ['This one’s a king. This one’s a dog. This one hasn’t told me yet.', 'You can have one, but you have to let it choose.'],
          },
        },
      },
    },
    {
      id: 'upper',
      name: 'Along the upper lake',
      outside: true,
      air: ['water', 'birds'],
      rows: [
        '################################################',
        '#...T....,.....T.....,.......T....,.....T...,..#',
        '#.,.....,....T......,....T.........,.........T.#',
        '#....T......,.....,........,...T......,........#',
        '#..,......T..........q.........,.....T....,....#',
        'k==============================================g',
        '#....,.......,.==........,2......h.......,.....#',
        '#.T.........T..==....,.........a....T........T.#',
        '#ZZZZZZZ.,.....==.....,...ZZZZZZZZZZZZZZ..,....#',
        '~~~~~~~~ZZZZZZZZZZZZZZZZZZ?~~~~~~~~~~~?ZZZZZZZZ~',
        '~~~~~~~~~~~?ZZZZZZZZZZ?~~~~~~~~~~~~C~~~~~~~~~~~~',
        '~~~~~~~~~~~~~~ZZZ1ZZ~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      ],
      marks: {
        k: { tile: 'I', thing: { kind: 'door', map: 'garden', mark: 'q', facing: 'left' } },
        g: { tile: 'I', thing: { kind: 'door', map: 'tower', mark: 'g', facing: 'right' } },
        q: { tile: 'P', thing: { kind: 'say', lines: ['Bollingen, straight on. There’s nothing in between, says the sign.', 'It means houses.'] } },
        h: { tile: 'n', thing: { kind: 'say', lines: ['A bench. You sat on one before, further down the lake.', 'What have you forgotten since then?'] } },
        2: { tile: 'φ', thing: { kind: 'entry', id: 'twice' } },
        1: { tile: '⌇', thing: { kind: 'say', lines: ['Something pale on the shingle. A branch, when you get close.', 'For a moment it was something else. What was it?'] } },
        a: {
          tile: '.',
          thing: {
            kind: 'person', name: 'Walker with a map', facing: 'up', look: { hair: 1, coat: 2, legs: 0, hat: true },
            lines: ['According to this we’re standing in the lake.', 'I’ve decided to trust the map. My feet are only a little wet.'],
          },
        },
      },
    },
  ],
};
