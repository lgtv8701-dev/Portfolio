import { chromium } from '@playwright/test';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
for (const path of ['/', '/work', '/skills']) {
  await page.goto('http://localhost:4173' + path);
  await page.waitForTimeout(400);
  const r = await page.evaluate(() => {
    const W = document.documentElement.clientWidth, out = [];
    document.querySelectorAll('body *').forEach(el => {
      const b = el.getBoundingClientRect();
      if (b.width === 0) return;
      if (b.right > W + 1 || b.left < -1) {
        out.push(`${el.tagName.toLowerCase()}.${(el.className || '').toString().trim().slice(0, 30)}  [${Math.round(b.left)} → ${Math.round(b.right)}]  w=${Math.round(b.width)}`);
      }
    });
    return { W, scroll: document.documentElement.scrollWidth, over: document.documentElement.scrollWidth - W, out: out.slice(0, 8) };
  });
  console.log(`\n${path}  viewport=${r.W} scrollWidth=${r.scroll} overflow=${r.over}`);
  r.out.forEach(l => console.log('   ' + l));
}
await browser.close();
