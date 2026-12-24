/** The sixteen colours of an EGA screen around 1990. One hex digit per colour in the drawings. */
export const EGA = [
  '#000000', '#0000aa', '#00aa00', '#00aaaa', '#aa0000', '#aa00aa', '#aa5500', '#aaaaaa',
  '#555555', '#5555ff', '#55ff55', '#55ffff', '#ff5555', '#ff55ff', '#ffff55', '#ffffff',
] as const;
/** Four of them stand in for the shades that panels and evidence marks are drawn with. */
export const EGA_SHADES = [EGA[0], '#3a3a9a', '#a9b6ff', EGA[15]] as const;
export const HEX: Record<string, number> = Object.fromEntries([...'0123456789abcdef'].map((c, i) => [c, i]));
