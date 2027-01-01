import { test, expect } from '@playwright/test';

/**
 * These use `request`, not `page`, on purpose. A social crawler fetches the URL
 * and parses the bytes — it never runs the app. Asserting through a browser
 * would pass on meta tags React wrote at runtime, which LinkedIn will never
 * see, and the bug this covers would sail straight through.
 */

const tag = (html, re) => (html.match(re) ?? [])[1] ?? null;
const title = html => tag(html, /<title>([^<]*)<\/title>/);
const ogTitle = html => tag(html, /<meta property="og:title" content="([^"]*)"/);
const ogDesc = html => tag(html, /<meta property="og:description" content="([^"]*)"/);
const canonical = html => tag(html, /<link rel="canonical" href="([^"]*)"/);
const ogImage = html => tag(html, /<meta property="og:image" content="([^"]*)"/);

const ROUTES = ['/', '/work', '/skills', '/experience', '/about', '/contact', '/work/midchains'];

test.describe('social cards', () => {
  test('every route serves its own card, without running any JavaScript',
    async ({ request }) => {
      const cards = {};
      for (const path of ROUTES) {
        const res = await request.get(path);
        expect(res.status(), `${path} should be served`).toBe(200);
        const html = await res.text();
        expect(title(html), `${path} has a title`).toBeTruthy();
        expect(ogTitle(html), `${path} has an og:title`).toBeTruthy();
        expect(ogDesc(html), `${path} has an og:description`).toBeTruthy();
        cards[path] = ogTitle(html);
      }

      // The actual bug: every path answered with the homepage card.
      const distinct = new Set(Object.values(cards));
      expect(distinct.size, `og:title should differ per route, got ${JSON.stringify(cards)}`)
        .toBe(ROUTES.length);
    });

  test('each route points at its own card image', async ({ request }) => {
    const images = {};
    for (const path of ROUTES) {
      const html = await (await request.get(path)).text();
      const src = ogImage(html);
      expect(src, `${path} has an og:image`).toBeTruthy();
      images[path] = src.split('/').pop();
    }
    expect(new Set(Object.values(images)).size,
      `each route needs its own card, got ${JSON.stringify(images)}`).toBe(ROUTES.length);

    // and the file is really there, not a 404 that previews as a blank card
    for (const [path, file] of Object.entries(images)) {
      const res = await request.get('/' + file);
      expect(res.status(), `card for ${path} (${file})`).toBe(200);
      expect(res.headers()['content-type']).toMatch(/image\/(png|jpeg)/);
    }
  });

  test('the head matches the page it belongs to', async ({ request }) => {
    const work = await (await request.get('/work')).text();
    expect(ogTitle(work)).toMatch(/Selected work/i);

    const midchains = await (await request.get('/work/midchains')).text();
    expect(ogTitle(midchains)).toMatch(/MidChains/i);
    // description comes from the project's own summary in src/data/projects.ts
    expect(ogDesc(midchains)).toMatch(/portals/i);
  });

  test('each route is canonical to itself, not to the homepage', async ({ request }) => {
    for (const path of ['/work', '/skills', '/work/midchains']) {
      const html = await (await request.get(path)).text();
      const href = canonical(html);
      if (href === null) continue;   // no SITE_URL in this build; nothing to check
      expect(href, `${path} canonical`).toMatch(new RegExp(`${path.replace(/\//g, '\\/')}$`));
    }
  });

  test('a prerendered route still boots the app and renders that page',
    async ({ page }) => {
      // The head is static, the body is the same SPA shell. If prerendering
      // ever diverged from the app, this is what would catch it.
      await page.goto('/work/midchains');
      await expect(page.getByRole('heading', { level: 1 })).toContainText(/MidChains/i);
    });

  test('paths with no prerendered file still reach the app', async ({ page }) => {
    // Only the 11 real routes get a file. Anything else falls through to the
    // SPA rewrite, so the app — not the static server — decides what happens.
    // An unknown project slug is handled by WorkDetail, which redirects to the
    // index rather than showing a 404.
    await page.goto('/work/not-a-real-project');
    await expect(page).toHaveURL(/\/work$/);

    // An unknown path anywhere else is the catch-all route.
    await page.goto('/nothing-here');
    await expect(page.locator('#main')).toContainText(/doesn.t exist/i);
  });
});
