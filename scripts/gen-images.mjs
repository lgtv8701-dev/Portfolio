/**
 * Renders the social card and the raster icons.
 *
 * Run it only when the design or the wording changes -- the output is committed
 * alongside the other static assets, so a normal build does not need a browser:
 *
 *   npm run images
 *
 * Playwright is already a dev dependency and its chromium is already installed,
 * so this needs nothing new. Fonts are inlined as data URIs rather than loaded
 * over the network, so the render is deterministic and works offline.
 */
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * The card and the icons are painted with the site's own tokens, read out of
 * src/styles/tokens.css rather than repeated here.
 *
 * They used to be hard-coded hexes, and the first palette change proved why
 * that is a trap: the site went teal and the social cards and favicons stayed
 * violet, with nothing to notice. Nobody looks at their own OG image.
 */
const tokens = (() => {
  const css = readFileSync(resolve(root, 'src/styles/tokens.css'), 'utf8');
  const light = css.match(/:root\[data-theme="light"\]\s*\{([\s\S]*?)\n\}/);
  if (!light) throw new Error('gen-images: no light theme block in tokens.css');
  return name => {
    const m = light[1].match(new RegExp(`--${name}:\\s*([^;]+);`));
    if (!m) throw new Error(`gen-images: no --${name} in tokens.css`);
    return m[1].trim();
  };
})();
const T = tokens;
const b64 = p => readFileSync(resolve(root, p)).toString('base64');
const face = (family, weight, file) => `@font-face{font-family:'${family}';font-weight:${weight};
  font-display:block;src:url(data:font/woff2;base64,${b64(file)}) format('woff2')}`;

const fonts = [
  face('Inter Tight', 700, 'node_modules/@fontsource/inter-tight/files/inter-tight-latin-700-normal.woff2'),
  face('Inter Tight', 600, 'node_modules/@fontsource/inter-tight/files/inter-tight-latin-600-normal.woff2'),
  face('Inter', 400, 'node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2'),
  face('Inter', 500, 'node_modules/@fontsource/inter/files/inter-latin-500-normal.woff2'),
].join('\n');

/* The brand monogram, same three stops as --sigil-1/2/3 in tokens.css. */
const sigil = (size, radius, font) => `
  <div style="width:${size}px;height:${size}px;border-radius:${radius}px;display:grid;
    place-items:center;color:#fff;font:700 ${font}px/1 'Inter Tight';letter-spacing:-.01em;
    background:linear-gradient(152deg,${T('sigil-1')} 0%,${T('sigil-2')} 52%,${T('sigil-3')} 100%);
    box-shadow:inset 0 0 0 1px rgba(255,255,255,.22),inset 0 ${size / 22}px 0 rgba(255,255,255,.55),
      inset 0 -${size / 11}px ${size / 4}px rgba(40,18,110,.38);
    position:relative;overflow:hidden">NM
    <div style="position:absolute;inset:0;background:radial-gradient(85% 62% at 24% 6%,
      rgba(255,255,255,.38),transparent 62%)"></div>
  </div>`;

const shell = body => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  ${fonts}
  *{margin:0;padding:0;box-sizing:border-box}
  body{font-family:'Inter',sans-serif;-webkit-font-smoothing:antialiased}
</style></head><body>${body}</body></html>`;

/* ── the social card ─────────────────────────────────────────────────────── */
const esc = v => String(v)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * One card per route. Only the middle block changes: the kicker, the heading
 * and the line under it. The frame, the mark and the chips stay identical, so
 * a shared link is recognisably from this site whichever page it points at.
 *
 * The homepage keeps its gradient treatment on the last word, which is why
 * `heading` is injected as markup rather than text — every other caller
 * passes escaped plain text through `esc`.
 */
const ogCard = ({ kicker, heading, sub }) => shell(`
<div style="width:1200px;height:630px;position:relative;overflow:hidden;background:${T('w1')}">
  <div style="position:absolute;width:620px;height:620px;border-radius:50%;filter:blur(84px);
    opacity:.44;background:${T('blob1')};top:-200px;left:-120px"></div>
  <div style="position:absolute;width:520px;height:520px;border-radius:50%;filter:blur(84px);
    opacity:.44;background:${T('blob2')};top:30%;right:-180px"></div>
  <div style="position:absolute;width:700px;height:700px;border-radius:50%;filter:blur(84px);
    opacity:.44;background:${T('blob3')};bottom:-320px;left:30%"></div>

  <div style="position:absolute;inset:56px;border-radius:34px;padding:58px 62px;
    display:flex;flex-direction:column;justify-content:space-between;
    background:rgba(255,255,255,.52);border:1px solid rgba(255,255,255,.92);
    box-shadow:0 2px 4px -1px rgba(28,33,74,.10),0 32px 60px -24px rgba(28,33,74,.26)">

    <div style="display:flex;align-items:center;gap:18px">
      ${sigil(64, 20, 24)}
      <div>
        <div style="font:600 25px/1.2 'Inter Tight';color:#0B0D14;letter-spacing:-.02em">Nikhil Mishra</div>
        <div style="font:400 16px/1.4 'Inter';color:#4A5165">SDET &amp; AI QA Automation Engineer</div>
      </div>
    </div>

    <div>
      <div style="font:600 17px/1 'Inter';color:${T('acc')};letter-spacing:.09em;text-transform:uppercase;margin-bottom:18px">${esc(kicker)}</div>
      <div style="font:700 ${heading.length > 46 ? 52 : 64}px/1.1 'Inter Tight';color:#0B0D14;letter-spacing:-.035em;max-width:940px">
        ${heading}
      </div>
      <div style="font:400 21px/1.5 'Inter';color:#434A5D;margin-top:20px;max-width:880px">
        ${esc(sub)}
      </div>
    </div>

    <div style="display:flex;gap:10px;align-items:center">
      ${['Playwright', 'Appium', 'Selenium', 'Java', 'TypeScript', 'CI/CD'].map(s => `
        <span style="font:500 16px/1 'Inter';color:#0B0D14;padding:11px 17px;border-radius:999px;
          background:rgba(255,255,255,.72);border:1px solid rgba(255,255,255,.92)">${s}</span>`).join('')}
      <span style="font:400 16px/1 'Inter';color:#4A5165;margin-left:auto">Delhi, India</span>
    </div>
  </div>
</div>`);

const icon = px => shell(
  `<div style="width:${px}px;height:${px}px;display:grid;place-items:center;background:${T('sigil-2')}">
     ${sigil(px, Math.round(px * 0.28), Math.round(px * 0.37))}
   </div>`);

const browser = await chromium.launch();
const shot = async (html, w, h, out) => {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  // JPEG for the cards, PNG for the icons. The card is a full-bleed gradient,
  // which is the worst case for PNG — the homepage one was 294KB, and eleven
  // of those is three megabytes of repo for images only a crawler ever fetches.
  const jpeg = out.endsWith('.jpg');
  const buf = await page.screenshot(jpeg ? { type: 'jpeg', quality: 88 } : { type: 'png' });
  writeFileSync(resolve(root, 'public', out), buf);
  await page.close();
  console.log(`  ${out.padEnd(22)} ${w}x${h}  ${(buf.length / 1024).toFixed(0)} KB`);
};

console.log('gen-images:');
// the homepage card keeps its PNG name and its gradient last word
await shot(ogCard({
  kicker: 'SDET & AI QA',
  heading: `Test automation for systems<br>where failure is
    <span style="background:linear-gradient(100deg,${T('sigil-2')},${T('sigil-1')});-webkit-background-clip:text;
      -webkit-text-fill-color:transparent">expensive.</span>`,
  sub: 'Four and a half years across consumer platforms at scale and a digital-asset banking stack.',
}), 1200, 630, 'og.png');

// and one per other route, named after its path
const { routeMeta, cardFile } = await import('./route-meta.mjs');
for (const r of routeMeta()) {
  if (r.path === '/') continue;
  await shot(
    ogCard({ kicker: r.card.kicker, heading: esc(r.card.heading), sub: r.description }),
    1200, 630, cardFile(r.path),
  );
}
await shot(icon(180), 180, 180, 'apple-touch-icon.png');
await shot(icon(192), 192, 192, 'icon-192.png');
await shot(icon(512), 512, 512, 'icon-512.png');
await browser.close();
