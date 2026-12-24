import type { Place } from './types.ts';

// Tiles are listed in src/art/tiles.ts. Any other character is a mark, explained under "marks".
export const burgholzli: Place = {
  id: 'burgholzli',
  name: 'Burghölzli, Zurich',
  palette: ['#17302b', '#4a7061', '#9dba93', '#e2ecc9'],
  tune: 'ward',
  start: { map: 'grounds', x: 14, y: 14, facing: 'up' },
  front: { map: 'grounds', at: [14, 1.5] },
  maps: [
    {
      id: 'grounds',
      name: 'Burghölzli, Zurich',
      air: ['birds'],
      rows: [
        'RRRRRRRRRRRRRRRRRRRRRRRRRRRRRR',
        'RRRRRRRRRRRRRRRRRRRRRRRRRRRRRR',
        'RRRRRRRRRRRRRRRRRRRRRRRRRRRRRR',
        'BwBBwBBwBBwBBwBBwBBwBBwBBwBBwB',
        'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
        'BwBBwBBwBBwBBBdBBBwBBwBBwBBwBB',
        '...,......T..===..T....,......',
        '.T..,...,....===....,..,...T..',
        '.....######..===..######......',
        '..T..#VVVV#..===..#....#...T..',
        '.....#....#..===..#.,..#......',
        '.....#V1VV#..===..#..T.#......',
        '.........g...===..............',
        '..============================',
        '.............===......,...qy..',
        '.T...,....T..===..T.......T...',
        '##############z###############',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      ],
      marks: {
        d: { tile: 'D', thing: { kind: 'door', map: 'downstairs', mark: 'd', facing: 'up' } },
        '1': { tile: 'V', thing: { kind: 'entry', id: 'garden' } },
        g: {
          tile: '.',
          thing: {
            kind: 'person', name: 'Gardener', facing: 'up',
            look: { hair: 1, coat: 1, legs: 0, hat: true },
            lines: [
              'Mind the beans.',
              'Some of them talk to me while we dig. Some talk to the beans. I answer for both.',
              'You can go in. The door sticks, but only the first time.',
            ],
          },
        },
        q: {
          tile: 'n',
          thing: { kind: 'say', lines: ['A bench facing the water. Nothing here to read.', 'What were you thinking about just before you sat down?'] },
        },
        y: {
          tile: '.',
          thing: {
            kind: 'person', name: 'Visitor', facing: 'left',
            look: { hair: 0, coat: 2, legs: 1 },
            lines: [
              'I came to see my brother. He asked how I was getting on out there.',
              'I said fine. He looked at me the way the doctors look at him.',
            ],
          },
        },
        z: {
          tile: 'I',
          thing: { kind: 'door', map: 'shore', mark: 'z', facing: 'down' },
        },
      },
    },
    {
      id: 'downstairs',
      name: 'Ground floor',
      air: ['clock'],
      rows: [
        'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
        'WMvMMvMMvMWMMMMuMMMMWMvMMvMMvMW',
        'Wb__b__1__Wo_______pWs_______pW',
        'W_________W_________W_________W',
        'W_________W___rrr___W__tt_2t__W',
        'W______________________i_c_c__W',
        'Wb__b__b__W___rrr___W_________W',
        'W___k_____W_________W_________W',
        'WWWWWWWWWWW___rrr___WWWWWWWWWWW',
        'WMMvMMvMMMW_________WMMvMMvMMMW',
        'Wsf_____p_W___rrr___Wb___b__3_W',
        'W_________W_________W_________W',
        'W___4_________rrr_____________W',
        'W___c_____W_j_______W_____t___W',
        'WWWWWWWWWWWWWWWdWWWWWWWWWWWWWWW',
      ],
      marks: {
        d: { tile: 'O', thing: { kind: 'door', map: 'grounds', mark: 'd', facing: 'down' } },
        u: { tile: 'U', thing: { kind: 'door', map: 'upstairs', mark: 'x', facing: 'down' } },
        '1': { tile: 'b', thing: { kind: 'entry', id: 'shoemaker' } },
        '2': { tile: 'N', thing: { kind: 'entry', id: 'proprietress' } },
        '3': { tile: 'H', thing: { kind: 'entry', id: 'theft' } },
        '4': { tile: 'L', thing: { kind: 'entry', id: 'ledger' } },
        i: {
          tile: '_',
          thing: {
            kind: 'person', name: 'Woman with mending', facing: 'right',
            look: { hair: 2, coat: 1, legs: 1 },
            lines: [
              'You’re standing in my light.',
              'Everyone asks what I’m making. Nobody asks who it’s for.',
              'If you find the key, it’s mine.',
            ],
          },
        },
        k: {
          tile: '_',
          thing: {
            kind: 'person', name: 'Nurse', facing: 'down',
            look: { hair: 1, coat: 2, legs: 1, apron: true },
            lines: [
              'Quietly, please. Not for them. For me.',
              'After enough nights you stop asking what a sound means and only ask whose it is.',
            ],
          },
        },
        j: {
          tile: '_',
          thing: {
            kind: 'person', name: 'Porter', facing: 'right',
            look: { hair: 0, coat: 0, legs: 1, hat: true },
            lines: [
              'Visitors may go wherever a door lets them. The doctors work upstairs.',
              'If something has a mark floating over it, there’s something to read. The shape tells you what kind of thing you’re being told.',
              'People arrive very sure which side of the door they belong on.',
            ],
          },
        },
      },
    },
    {
      id: 'upstairs',
      name: 'Upper floor',
      rows: [
        'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
        'WMvM6MMvMMWM0MMxMMMMWMvMM9MMvMW',
        'W_7f_____pWp_______sWss_____o_W',
        'W_________W_________W_________W',
        'W____5____W___rrr___W___8_e___W',
        'W____c__________________c_c___W',
        'W_______l_W___rrr___W_________W',
        'WWWWWWWWWWW_________WWWWWWWWWWW',
        'WMMvMMvMMMW___rrr___WMMMvMvMMMW',
        'Wsas_ff_ffW_________W______z__W',
        'W_________W___rrr___W____h____W',
        'W__t__________________________W',
        'W__c___m__Wp_______pW_________W',
        'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
      ],
      marks: {
        x: { tile: 'X', thing: { kind: 'door', map: 'downstairs', mark: 'u', facing: 'down' } },
        '0': { tile: 'E', thing: { kind: 'entry', id: 'bleuler' } },
        '5': { tile: 'S', thing: { kind: 'entry', id: 'wordlist' } },
        '6': { tile: 'K', thing: { kind: 'entry', id: 'complex' } },
        '7': { tile: 'f', thing: { kind: 'entry', id: 'cabinet' } },
        '8': { tile: 'L', thing: { kind: 'entry', id: 'seances' } },
        '9': { tile: 'Q', thing: { kind: 'entry', id: 'sun' } },
        e: { tile: 'L', thing: { kind: 'entry', id: 'preface' } },
        a: { tile: 's', thing: { kind: 'entry', id: 'spielrein' } },
        z: { tile: 'β', thing: { kind: 'descent', to: 'dream' } },
        h: {
          tile: 'c',
          thing: { kind: 'say', lines: ['A room nobody uses. Someone has turned the chair to face the window.', 'Which of your own rooms do you avoid?'] },
        },
        l: {
          tile: '_',
          thing: {
            kind: 'person', name: 'Assistant', facing: 'left',
            look: { hair: 1, coat: 3, legs: 1, beard: true },
            lines: [
              'You can sit down at the desk if you like. The words don’t bite.',
              'I’ve been on both sides of that table. I prefer holding the watch.',
              'If you’re tired, there’s a bed made up in the far room.',
              'People lie down for a minute. An hour later they come out looking as if they’ve been walking.',
            ],
          },
        },
        m: {
          tile: '_',
          thing: {
            kind: 'person', name: 'Records clerk', facing: 'up',
            look: { hair: 0, coat: 1, legs: 0 },
            lines: [
              'I file what they write down. For what they leave out I have no drawer.',
              'Look at the spines. Then look at who gets asked about them.',
            ],
          },
        },
      },
    },
  ],
};
