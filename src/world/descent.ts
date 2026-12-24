import type { Cell } from '../modes/body.ts';
import type { FigureName } from '../art/below.ts';
import type { Thing } from './types.ts';

export type BelowThing = Extract<Thing, { kind: 'entry' | 'say' | 'door' }>;
export interface BelowMark { thing: BelowThing; figure?: FigureName; /** Squares between the mark and its figure. */ aside?: number; ladder?: boolean }
export interface Layer { name: string; from: number; look: 'stage' | 'cellar' | 'deep' }

/**
 * The side-view level: three layers under the boathouse. "#" is solid, "-" a ledge you can jump up through, "H" a ladder,
 * "%" solid but covered by a figure.
 * Small letters listed in src/art/below.ts are scenery. Anything under "marks" can be looked at or walked into.
 * There is nothing to lose here, and Escape or the Wake up button leaves from anywhere.
 */
export const descent = {
  start: { x: 6, y: 2 },
  layers: [
    { name: 'The stage', from: 0, look: 'stage' },
    { name: 'What you put away', from: 12, look: 'cellar' },
    { name: 'What nobody put there', from: 27, look: 'deep' },
  ] as Layer[],
  rows: [
    '######x#################################',
    '#     H  m    m     m      m       cc  #',
    '#     H                            cc  #',
    '#     H                  a         cc  #',
    '#     H------    -----  -------    cc  #',
    '#     H                          ---c  #',
    '#cc   H                            cc  #',
    '#cc   H                            ----#',
    '#cc   H                            cc  #',
    '#cc   H         1               ---cc  #',
    '#cc b H  l l l ----- l l l         cc  #',
    '##############################H#########',
    '##############################H#########',
    '#    r     r       r     r    H    r   #',
    '#    r             r          H        #',
    '#                             H        #',
    '#   d               r         H    2   #',
    '#------   ---   ----    ################',
    '#                  ---- ################',
    '#         r             ##r     r   r  #',
    '#             ----       r          r  #',
    '#                                      #',
    '#                   ----               #',
    '#                                      #',
    '#             ----                     #',
    '#      3                          e    #',
    '####H###################################',
    '####H###################################',
    '#   H                                  #',
    '#   H                                  #',
    '#   H                                  #',
    '#   H             4                5   #',
    '#   H          -------     ---  -------#',
    '#   H                                  #',
    '#   H     ---           ---            #',
    '#   H                                  #',
    '#   H          ---         ---         #',
    '#   H                             %%%%%#',
    '#   H             ---   ---       %%%%%#',
    '#        6         g      7  8   y%%%%%#',
    '####################www#################',
    '########################################',
  ],
  marks: {
    x: { ladder: true, thing: { kind: 'door', map: 'boathouse', mark: '0', facing: 'down' } },
    y: { thing: { kind: 'door', map: 'garden', mark: 'g', facing: 'left' } },
    1: { figure: 'mask', thing: { kind: 'entry', id: 'persona' } },
    2: { figure: 'hero', thing: { kind: 'entry', id: 'hero' } },
    3: { figure: 'pole', thing: { kind: 'entry', id: 'layers' } },
    4: { figure: 'pair', thing: { kind: 'entry', id: 'elijah' } },
    5: { figure: 'oldman', thing: { kind: 'entry', id: 'philemon' } },
    6: { figure: 'shades', thing: { kind: 'entry', id: 'dead' } },
    7: { figure: 'feet', thing: { kind: 'entry', id: 'feet' } },
    8: { figure: 'monster', aside: 5, thing: { kind: 'entry', id: 'monster' } },
    a: { figure: 'rail', thing: { kind: 'say', lines: ['A rail of masks. One of them is still warm.', 'Which one would people miss first if you stopped wearing it?'] } },
    b: { figure: 'seats', thing: { kind: 'say', lines: ['Rows of seats, all dark. You can’t tell whether anyone is sitting there.', 'Do you stand differently now?'] } },
    d: { figure: 'drawer', thing: { kind: 'say', lines: ['A drawer that won’t quite shut. There’s something behind it.', 'What did you put away as a child and never look for again?'] } },
    e: { figure: 'horse', thing: { kind: 'say', lines: ['A wooden horse with one ear gone.', 'What could you still draw from memory, although it was thrown out years ago?'] } },
    g: { figure: 'ripple', thing: { kind: 'say', lines: ['The water gives back someone about your height, a little later than you move.', 'You can wait for it to catch up. Or you can go first.'] } },
  } as Record<string, BelowMark>,
};
export type Descent = typeof descent;

const charAt = (x: number, y: number) => descent.rows[y]?.[x] ?? '#';
export const markAt = (x: number, y: number): BelowMark | undefined => descent.marks[charAt(x, y)];
export function cellAt(x: number, y: number): Cell {
  const ch = charAt(x, y);
  if (ch === '#' || ch === '%') return 'solid';
  if (ch === '-') return 'ledge';
  return ch === 'H' || descent.marks[ch]?.ladder ? 'ladder' : 'air';
}
/** Where each mark stands, in squares. */
export const marksBelow = descent.rows.flatMap((r, y) => [...r].flatMap((ch, x) => (ch in descent.marks ? [{ ch, x, y, ...descent.marks[ch] }] : [])));
export const layerAt = (y: number) => descent.layers.filter((l) => y >= l.from).at(-1)!;
