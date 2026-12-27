/**
 * Writes robots.txt, sitemap.xml and llms.txt into public/.
 *
 * These are generated rather than hand-written for one reason: the sitemap has
 * to list every route, and a hand-maintained list rots the moment a case study
 * is added. The slugs are read straight out of the data file the app renders.
 *
 * The absolute origin comes from SITE_URL, because a sitemap cannot use
 * relative URLs. Without it, the sitemap and the `Sitemap:` directive are
 * skipped rather than filled with a guessed domain -- robots.txt is perfectly
 * valid without one.
 *
 *   SITE_URL=https://your-domain.com npm run build
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
/**
 * The absolute origin for the sitemap, canonical and og:image.
 *
 * Netlify sets URL to the site's address and DEPLOY_PRIME_URL to a branch or
 * preview deploy's own address, so neither needs configuring: a preview gets
 * its own canonical rather than claiming to be production. SITE_URL overrides
 * both, for building against a custom domain or locally.
 *
 * Trailing slashes are stripped, so https://example.com/ and
 * https://example.com behave the same.
 */
const site = (process.env.SITE_URL || process.env.DEPLOY_PRIME_URL || process.env.URL || '')
  .replace(/\/+$/, '');
const abs = p => (site ? site + p : p);

const projects = readFileSync(resolve(root, 'src/data/projects.ts'), 'utf8');
const slugs = [...projects.matchAll(/slug:\s*'([^']+)'/g)].map(m => m[1]);
if (!slugs.length) throw new Error('gen-seo: no project slugs found in src/data/projects.ts');

const routes = ['/', '/work', '/skills', '/experience', '/about', '/contact',
  ...slugs.map(s => `/work/${s}`)];

const write = (name, body) => {
  const file = resolve(root, 'public', name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, body);
  return name;
};

/* ── robots.txt ──────────────────────────────────────────────────────────
   Before this file existed the SPA fallback answered /robots.txt with the
   app shell, so crawlers parsed a page of HTML as directives. Lighthouse
   counted 31 errors. A real file wins over the fallback. */
const written = [write('robots.txt', [
  'User-agent: *',
  'Allow: /',
  '',
  '# The resume is meant to be found.',
  'Allow: /Nikhil_Mishra_SDET_QA_Resume.pdf',
  ...(site ? ['', `Sitemap: ${site}/sitemap.xml`] : []),
  '',
].join('\n'))];

/* ── sitemap.xml ───────────────────────────────────────────────────────
   Without SITE_URL, any sitemap sitting in public/ is DELETED rather than just
   skipped. Skipping alone left a stale one behind: a build run once with a
   placeholder domain wrote public/sitemap.xml, and every later build happily
   copied that fake domain into dist. A sitemap full of URLs on someone else's
   host is worse than no sitemap at all. */
const sitemapPath = resolve(root, 'public', 'sitemap.xml');
if (!site && existsSync(sitemapPath)) {
  rmSync(sitemapPath);
  console.warn('gen-seo: removed a stale public/sitemap.xml (no SITE_URL set)');
}
if (site) {
  const today = new Date().toISOString().slice(0, 10);
  written.push(write('sitemap.xml', [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...routes.map(r => `  <url><loc>${site}${r}</loc><lastmod>${today}</lastmod>` +
      `<priority>${r === '/' ? '1.0' : '0.7'}</priority></url>`),
    '</urlset>',
    '',
  ].join('\n')));
}

/* ── llms.txt ────────────────────────────────────────────────────────────
   Same root cause as robots.txt: the fallback served HTML here too, which
   Lighthouse read as a malformed llms.txt. Format per llmstxt.org. */
written.push(write('llms.txt', [
  '# Nikhil Mishra — SDET & AI QA Automation Engineer',
  '',
  '> Four and a half years building test automation for systems where failure is',
  '> expensive: consumer platforms at Meta scale and the MidChains digital-asset',
  '> banking stack. Playwright, Appium and Selenium frameworks, API coverage, and',
  '> CI/CD. Based in Delhi, India. Open to SDET and AI QA roles.',
  '',
  'This is a personal portfolio. It is a static site with no API and no user accounts.',
  '',
  '## Pages',
  '',
  `- [Home](${abs('/')}): headline summary and an interactive explainer of how an automated suite runs.`,
  `- [Work](${abs('/work')}): five client case studies, filterable by domain.`,
  `- [Skills](${abs('/skills')}): tools, frameworks and the four areas owned end to end.`,
  `- [Experience](${abs('/experience')}): roles, clients and education in date order.`,
  `- [About](${abs('/about')}): background, measured outcomes, awards and certifications.`,
  `- [Contact](${abs('/contact')}): email, phone, LinkedIn and a contact form.`,
  '',
  '## Case studies',
  '',
  ...slugs.map(s => `- [${s}](${abs(`/work/${s}`)}): context, constraint, approach and outcome.`),
  '',
  '## Documents',
  '',
  `- [Résumé (PDF)](${abs('/Nikhil_Mishra_SDET_QA_Resume.pdf')}): full work history.`,
  '',
].join('\n')));

console.log(`gen-seo: wrote ${written.join(', ')}` +
  (site ? ` for ${site}` : ' (no SITE_URL set — sitemap.xml skipped)'));
