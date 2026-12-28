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

- **Vercel** — `vercel.json`, with the functions in `api/`
- **Netlify** — `netlify.toml` and `public/_redirects`, functions in `netlify/functions/`
- **GitHub Pages** — static only; there is nowhere for the API to run

Both hosts are configured, because the handlers themselves are host-agnostic:
`server/` holds the logic written against the Web platform's `Request` and
`Response`, and each host gets a thin entry file. `server/http.ts` bridges Node's
request and response objects for Vercel, which does not pass Web types.

Three routing rules matter, in this order:

1. **`/api/*` must reach the functions and never the SPA fallback.** If a function
   fails to deploy and a catch-all answers `POST /api/contact` with `index.html`
   and a 200, the form reads that as success and tells the visitor their enquiry
   was sent when nothing received it. Both configs exclude `/api` from the
   fallback explicitly, rather than relying on match order.
2. **`/.well-known/*` must answer 404**, not the app shell. Lighthouse fetches
   `/.well-known/ard.json`; HTML there reads as a broken agent manifest and scores
   zero, while a real 404 is correctly ignored. A Vite middleware covers
   `dev` and `preview`.
3. Everything else falls back to `/index.html` with a **200**.

### Environment variables

Set on the host, never in the repo:

| Variable | Required | Notes |
| --- | --- | --- |
| `RESEND_API_KEY` | yes | without it the contact endpoint answers 502 |
| `CONTACT_TO` | no | defaults to the address on the contact page |
| `CONTACT_FROM` | no | defaults to Resend's sandbox sender |

Resend's sandbox sender only delivers to the address the Resend account was
registered with. To receive at any other address, verify a domain in Resend and
set `CONTACT_FROM` to something on it — that is also the SPF and DKIM step,
without which the mail is accepted and filed as spam.

### The site origin

Both hosts expose it to the build, so there is normally nothing to set: Netlify
supplies `URL` and `DEPLOY_PRIME_URL`, Vercel supplies `VERCEL_URL`. `SITE_URL`
overrides them, for a custom domain or a local build:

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
