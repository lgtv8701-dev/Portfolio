# Nikhil Mishra — portfolio

SDET & AI QA automation engineer. Vite + React + TypeScript, glassmorphic, light and dark.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
```

| Script | What it does |
|---|---|
| `npm run dev` | Dev server with HMR |
| `npm run build` | Type-check, then build to `dist/` |
| `npm run preview` | Serve the built site on :4173 |
| `npm run icons` | Regenerate the brand-icon sprite |
| `npm test` | Playwright suite (builds + serves first) |

## Tests

68 tests across 7 specs, run against the **production build** rather than the dev
server, so what is verified is what ships.

```bash
npx playwright install        # once — downloads the browsers
npm test                      # all four projects
npx playwright test --project=chromium
npx playwright show-report
```

| Spec | Covers |
|---|---|
| `nav.spec.js` | Every route, titles, 404, unknown case study, scroll reset, skip link |
| `work-filter.spec.js` | Category filtering and `aria-pressed` state |
| `theme.spec.js` | OS default, toggle, persistence across reload and route, no flash |
| `contact.spec.js` | Field validation, `aria-invalid`, phone kept out of the markup |
| `responsive.spec.js` | Horizontal overflow at 375/768/1440 on every page |
| `a11y.spec.js` | axe-core, WCAG 2.1 AA, every page, both themes |
| `motion.spec.js` | `prefers-reduced-motion` stops the backdrop and marquee |

Two helper scripts for debugging, not part of the suite:
`node scripts/axe-report.mjs` prints axe violations with the offending colours;
`node scripts/find-overflow.mjs` names the elements causing horizontal overflow.
Both expect `npm run preview` to be running.

## Editing content

All copy lives in `src/data/` — nothing in `src/data` requires touching a component.

| File | Holds |
|---|---|
| `profile.ts` | Name, contact, headline, metrics, certifications, awards |
| `projects.ts` | The five case studies, including full detail pages |
| `skills.ts` | Icon grid, written skill list, the four capabilities |
| `experience.ts` | Companies and the projects under each |
| `approach.ts` | The three "how I work" points |

## Icons

`npm run icons` regenerates `src/components/IconSprite.tsx` from two packages:

- **`@iconify-json/logos`** — 21 marks, full colour
- **`simple-icons`** — JMeter only, tinted to its brand hex

Both are needed: **Playwright, Azure DevOps and Oracle were withdrawn from
simple-icons over trademark policy.** Maven and Oracle are wordmarks (512×139 and
512×67) and squash illegibly in a square tile, so they appear as text instead.
Copilot, GitHub and Apple ship as pure black and are inverted on dark tiles.

## Contact form

The form posts to `/api/contact`, a Netlify Function that sends the message through
[Resend](https://resend.com). The visitor's address goes in Reply-To.

| Variable | Required | Default |
|---|---|---|
| `RESEND_API_KEY` | yes | none; without it every send answers 502 |
| `CONTACT_TO` | no | `profile.email` |
| `CONTACT_FROM` | no | `Portfolio <onboarding@resend.dev>` |

The default sender only delivers to the address the Resend account was registered
with. To send anywhere else, verify a domain in Resend and set `CONTACT_FROM` to an
address on it. When a send fails, the reason is in the `contact` function's log.

Build with `VITE_CONTACT_ENDPOINT=''` to hand visitors a mailto draft instead. The
phone number is assembled in JS on click, so it is not in the served HTML for
scrapers to lift.

## Deploy

Static output. Any host works, but the router needs **all paths rewritten to
`/index.html`** or deep links will 404.

- **Netlify** — `public/_redirects` is already set up
- **Vercel** — zero config, it detects Vite
- **GitHub Pages** — needs `base` set in `vite.config.ts` plus a 404.html fallback

Two rules matter, in this order:

1. `/.well-known/*` must answer **404**, not the app shell. Lighthouse fetches
   `/.well-known/ard.json`; HTML there reads as a broken agent manifest and scores
   zero, while a real 404 is correctly ignored. `public/_redirects` covers Netlify
   and a Vite middleware covers `dev`/`preview`; on any other host, add the
   equivalent rule yourself.
2. Everything else falls back to `/index.html` with a **200**.

### Set your domain before deploying

```bash
SITE_URL=https://your-domain.com npm run build
```

`robots.txt`, `sitemap.xml` and `llms.txt` are generated into `public/` by
`scripts/gen-seo.mjs` (slugs read from `src/data/projects.ts`, so the sitemap cannot
go stale). `SITE_URL` also makes `og:image`, `og:url` and `canonical` absolute.

Without it the build still succeeds, but it **warns**, the sitemap is skipped, and
**link previews will not render** — LinkedIn and X fetch the card out of band and
reject a relative `og:image`.

### Security headers

`dist/_headers` is generated at build time with a CSP that allows no inline script
except the theme-setter in `index.html`, pinned by `sha256` read back out of the built
HTML so it cannot drift. The same headers are served by `npm run dev` and
`npm run preview`, so the policy is exercised locally rather than only in production.

`style-src` needs `'unsafe-inline'` because React writes a style attribute for every
`style={{…}}` prop. `require-trusted-types-for` is deliberately **not** set — it
changes how the DOM accepts markup and nothing here is tested against it.

The contact form posts to the site's own origin. If you point it at another host, add
that origin to `connect-src` in `vite.config.ts` or the fetch will be blocked.

### Social card and icons

```bash
npm run images
```

Renders `og.png` (1200×630), `apple-touch-icon.png` and the 192/512 PNGs with
Playwright, from the template in `scripts/gen-images.mjs`. It is **not** part of
`npm run build` — the output only changes when the design does, so a normal build
needs no browser. Re-run it if you change the headline, the stack list or the monogram.

## Design notes

See `plan.md`. The short version: glass only reads if there is something worth
seeing behind it, which is why the backdrop has four saturated blobs and a mesh
grid rather than a flat wash. Text colours are tuned against the *worst case* —
a panel over the most saturated part of the backdrop — not against the average.
