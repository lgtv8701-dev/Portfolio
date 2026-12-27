// Prints axe violations with the offending colours. Expects `npm run preview` running.
// Usage: node scripts/axe-report.mjs [path] [--mobile]
import { chromium, devices } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const path = process.argv[2]?.startsWith('/') ? process.argv[2] : '/';
const mobile = process.argv.includes('--mobile');

const browser = await chromium.launch();
for (const scheme of ['light', 'dark']) {
  const ctx = await browser.newContext({ ...(mobile ? devices['iPhone 13'] : {}), colorScheme: scheme });
  const page = await ctx.newPage();
  await page.goto('http://localhost:4173' + path);
  await page.waitForTimeout(600);
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const serious = violations.filter(v => ['serious', 'critical'].includes(v.impact));
  console.log(`\n═══ ${path} · ${mobile ? 'mobile' : 'desktop'} · ${scheme} — ${serious.length} serious`);
  for (const v of serious) {
    console.log(`\n  ${v.id} — ${v.help}`);
    for (const n of v.nodes.slice(0, 6)) {
      console.log(`    ${n.target}`);
      console.log(`      ${(n.failureSummary || '').split('\n').filter(l => l.trim()).slice(1).join(' | ')}`);
    }
    if (v.nodes.length > 6) console.log(`    …and ${v.nodes.length - 6} more`);
  }
  await ctx.close();
}
await browser.close();
