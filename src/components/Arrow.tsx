/**
 * The "→" and "←" characters (U+2192 / U+2190) are in neither the latin nor the
 * latin-ext subset that @fontsource ships, so they were rendering from whatever
 * system font happened to have them — a different weight and baseline from the
 * text beside them. These draw the arrows instead, in the current colour and
 * scaled to the current font size, so they always match.
 */
const base = {
  className: 'arr', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round',
  'aria-hidden': true, focusable: 'false',
} as const;

export const ArrowRight = () => <svg {...base}><path d="M5 12h13M13 6l6 6-6 6" /></svg>;
export const ArrowLeft = () => <svg {...base}><path d="M19 12H6M11 6l-6 6 6 6" /></svg>;
