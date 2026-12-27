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
    background:linear-gradient(152deg,#8A62FF 0%,#5B3DE8 52%,#6A2FC9 100%);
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
const og = shell(`
<div style="width:1200px;height:630px;position:relative;overflow:hidden;background:#F4F5F9">
  <div style="position:absolute;width:620px;height:620px;border-radius:50%;filter:blur(84px);
    opacity:.44;background:#5B6CFF;top:-200px;left:-120px"></div>
  <div style="position:absolute;width:520px;height:520px;border-radius:50%;filter:blur(84px);
    opacity:.44;background:#35C2E0;top:30%;right:-180px"></div>
  <div style="position:absolute;width:700px;height:700px;border-radius:50%;filter:blur(84px);
    opacity:.44;background:#9E6BF5;bottom:-320px;left:30%"></div>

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
      <div style="font:700 64px/1.1 'Inter Tight';color:#0B0D14;letter-spacing:-.035em;max-width:900px">
        Test automation for systems<br>where failure is
        <span style="background:linear-gradient(100deg,#5B3DE8,#8A62FF);-webkit-background-clip:text;
          -webkit-text-fill-color:transparent">expensive.</span>
      </div>
      <div style="font:400 21px/1.5 'Inter';color:#434A5D;margin-top:20px;max-width:820px">
        Four and a half years across consumer platforms at scale and a digital-asset banking stack.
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
  `<div style="width:${px}px;height:${px}px;display:grid;place-items:center;background:#5B3DE8">
     ${sigil(px, Math.round(px * 0.28), Math.round(px * 0.37))}
   </div>`);

const browser = await chromium.launch();
const shot = async (html, w, h, out) => {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const buf = await page.screenshot({ type: 'png' });
  writeFileSync(resolve(root, 'public', out), buf);
  await page.close();
  console.log(`  ${out.padEnd(22)} ${w}x${h}  ${(buf.length / 1024).toFixed(0)} KB`);
};

console.log('gen-images:');
await shot(og, 1200, 630, 'og.png');
await shot(icon(180), 180, 180, 'apple-touch-icon.png');
await shot(icon(192), 192, 192, 'icon-192.png');
await shot(icon(512), 512, 512, 'icon-512.png');
await browser.close();
