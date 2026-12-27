/**
 * Verifies text contrast in the WORST case: a glass card sitting over the most
 * saturated part of the animated backdrop. Reads the real values out of
 * src/styles/tokens.css, so it cannot drift from what ships.
 *
 *   node scripts/check-contrast.mjs
 */
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');

const block = theme => {
  const m = css.match(new RegExp(`\\[data-theme="${theme}"\\]\\s*\\{([\\s\\S]*?)\\n\\}`));
  if (!m) throw new Error(`no ${theme} block`);
  return m[1];
};
const tok = (theme, name) => {
  const m = block(theme).match(new RegExp(`--${name}:\\s*([^;]+);`));
  return m ? m[1].trim() : null;
};

const parse = v => {
  let m = v.match(/#([0-9a-f]{6})/i);
  if (m) return [[1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16)), 1];
  m = v.match(/rgba?\(([^)]+)\)/);
  if (!m) throw new Error(`cannot parse ${v}`);
  const p = m[1].split(',').map(n => parseFloat(n));
  return [[p[0], p[1], p[2]], p[3] ?? 1];
};

const over = (fg, a, bg) => fg.map((c, i) => a * c + (1 - a) * bg[i]);
const lin = c => { c /= 255; return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); };
const L = c => .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]);
const ratio = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

let failed = 0;

for (const theme of ['light', 'dark']) {
  // the most saturated blob over the deepest wash, then the card fill on top
  const [blob, blobA] = parse(tok(theme, 'blob3'));
  const bop = parseFloat(tok(theme, 'bop'));
  const [wash] = parse(tok(theme, 'w3'));
  const [fill, fillA] = parse(tok(theme, 'mat'));

  let bg = over(blob, bop * blobA, wash);
  bg = over(fill, fillA, bg);

  console.log(`\n${theme.toUpperCase()}  mat ${fillA} over blob3 @${bop}  →  rgb(${bg.map(Math.round)})`);

  for (const name of ['txt', 'mut', 'fnt', 'acc', 'pass']) {
    const [c] = parse(tok(theme, name));
    const r = ratio(c, bg);
    const ok = r >= 4.5;
    if (!ok) failed += 1;
    console.log(`  --${name.padEnd(5)} ${tok(theme, name).padEnd(10)} ${r.toFixed(2)}:1  ${ok ? 'PASS' : 'FAIL'}`);
  }

  // white on the primary button
  const [accFill] = parse(tok(theme, 'acc-fill'));
  const r = ratio([255, 255, 255], accFill);
  if (r < 4.5) failed += 1;
  console.log(`  white on --acc-fill   ${r.toFixed(2)}:1  ${r >= 4.5 ? 'PASS' : 'FAIL'}`);
}

console.log(failed ? `\n${failed} failing` : '\nall pass');
process.exit(failed ? 1 : 0);
