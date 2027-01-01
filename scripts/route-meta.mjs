/**
 * One description of every route: its title, its social copy, and the card
 * image it should show.
 *
 * Social crawlers do not run JavaScript. LinkedIn, X, Slack and WhatsApp fetch
 * the URL, read the <head> out of the raw HTML and stop. A single-page app
 * serves the same index.html for every path, so until now every link to this
 * site — a specific case study included — previewed as the generic homepage
 * card. Client-side meta updates are invisible to them; the only fix is to put
 * the right <head> in the HTML at that path, which is what the prerender
 * plugin in vite.config.ts does with this list.
 *
 * Project routes are read out of src/data/projects.ts rather than repeated
 * here, the same way scripts/gen-seo.mjs reads the slugs, so adding a project
 * cannot leave its card stale.
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** 'a' + 'b' across lines is one string in the source; join it back. */
const joinParts = raw =>
  [...raw.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(m => m[1].replace(/\\'/g, "'")).join('');

function projects() {
  const src = readFileSync(resolve(root, 'src/data/projects.ts'), 'utf8');
  // split on the slug key so each block belongs to exactly one project
  const blocks = src.split(/\n\s*slug:\s*'/).slice(1);
  return blocks.map(b => {
    const slug = b.slice(0, b.indexOf("'"));
    const field = name => {
      const m = b.match(new RegExp(`${name}:\\s*((?:\\s*'(?:[^'\\\\]|\\\\.)*'\\s*\\+?)+)`));
      return m ? joinParts(m[1]) : '';
    };
    return { slug, client: field('client'), domain: field('domain'), summary: field('summary') };
  });
}

/** Trim to a length social cards will not cut mid-word. */
const clamp = (s, n = 200) => {
  if (s.length <= n) return s;
  const cut = s.slice(0, n);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:]$/, '') + '…';
};

const NAME = 'Nikhil Mishra';
const ROLE = 'SDET & AI QA Automation Engineer';

const STATIC = [
  {
    path: '/',
    title: `${NAME} — ${ROLE}`,
    description:
      'Test automation for systems where failure is expensive. Playwright, Appium and Selenium ' +
      'across consumer platforms at scale and a digital-asset banking stack.',
    card: { kicker: 'SDET & AI QA', heading: 'Test automation for systems where failure is expensive.' },
  },
  {
    path: '/work',
    title: `Selected work — ${NAME}`,
    description:
      'Five engagements, five domains. Digital-asset banking, social platforms at scale, internal AI ' +
      'tooling, health insurance and core banking — each with the constraint and what changed.',
    card: { kicker: 'Selected work', heading: 'Five engagements, five domains.' },
  },
  {
    path: '/skills',
    title: `The stack — ${NAME}`,
    description:
      'Tools I actually ship with, grouped by what they are for: Playwright, Appium, Selenium, ' +
      'Java and TypeScript, API and CI/CD, and the AI systems now inside the test loop.',
    card: { kicker: 'The stack', heading: 'Tools I actually ship with.' },
  },
  {
    path: '/experience',
    title: `Experience — ${NAME}`,
    description:
      'Four and a half years as an SDET: core banking at Yes Bank, insurance claims at Hexaware, ' +
      'Facebook and Instagram at Meta scale, and digital-asset banking at MidChains.',
    card: { kicker: 'Experience', heading: "Where I've worked." },
  },
  {
    path: '/about',
    title: `About — ${NAME}`,
    description:
      'An SDET who started in core banking, where being wrong has regulatory consequences. ' +
      'Now testing the systems that write tests — LLM and RAG applications judged on grounding.',
    card: { kicker: 'About', heading: NAME },
  },
  {
    path: '/demo',
    title: `Run the pipeline — ${NAME}`,
    description:
      'Break the app and watch the deploy stop. Browser tests, then the API behind them, then ' +
      'CI/CD — injected defects halt the pipeline at the stage that notices, and production ' +
      'never gets the build.',
    card: { kicker: 'Run the pipeline', heading: 'Break the app. Watch the deploy stop.' },
  },
  {
    path: '/contact',
    title: `Contact — ${NAME}`,
    description:
      "Let's talk about your test strategy. Open to SDET and AI QA roles, based in Delhi, India.",
    card: { kicker: 'Contact', heading: "Let's talk about your test strategy." },
  },
];

/** Where a route's card image lives. '/work/midchains' -> 'og-work-midchains.jpg'. */
export const cardFile = path =>
  path === '/' ? 'og.png' : 'og' + path.replace(/\//g, '-') + '.jpg';

export function routeMeta() {
  return [
    ...STATIC,
    ...projects().map(p => ({
      path: `/work/${p.slug}`,
      title: `${p.client} — ${NAME}`,
      description: clamp(p.summary),
      card: { kicker: p.domain, heading: p.client },
    })),
  ];
}
