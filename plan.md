# Portfolio Website — Plan
**Nikhil Mishra · SDET / AI QA Automation Engineer**
Date: 2026-12-25 · Status: **built** — see [README.md](README.md) to run it

---

## 1. Research summary

### 1.1 Reference site (Squarespace Portfolios) — structure I'm borrowing
Fetched and analysed `squarespace.com/solutions/personal/portfolios`. It is a block-based
marketing page, not an editorial layout. The reusable skeleton:

| # | Squarespace block | My portfolio equivalent |
|---|---|---|
| 1 | Eyebrow + one-line H1 + single CTA + micro-copy | Hero: "SDET / AI QA Automation Engineer" + "View my work" |
| 2–5 | 4 repeated blocks: H2 + short para + **3 bullets** + text link + screenshot | 4 capabilities — **v2: a calm 2×2 grid, not alternating marketing blocks** |
| 6 | "One platform…" + browse CTA | Impact metrics strip |
| 7 | 3-device promo | Terminal / test-report visual |
| 8 | 3-column card row | 3 featured case studies |
| 9 | FAQ accordion (6 Q) | ~~FAQ~~ — **v2: cut, replaced by a 3-point "How I work"** |
| 10 | 2-up support cards | Resume download + LinkedIn cards |
| 11 | Closing CTA + reassurance line | "Let's talk" + "Replies within 24 hrs" |
| — | Multi-column footer with link groups + social | Same, 4 columns |

**Key takeaways applied:** one idea per section; max ~40 words of body copy per block;
exactly 3 bullets per pillar; a CTA repeated at top, middle and bottom; generous vertical
rhythm. Header is a mega-menu — too heavy for a personal site, so I'll use a simple
5-item nav instead.

### 1.2 Glassmorphism — what makes it work (and what breaks it)
- **Needs a busy backdrop.** Frosted glass is invisible over flat colour. So: an animated
  aurora/mesh gradient behind everything, plus a faint noise texture to kill gradient banding.
- **The recipe per panel:** translucent fill + `backdrop-filter: blur()` + saturate + a 1px
  semi-transparent border + a top inner highlight (`inset 0 1px 0 rgba(255,255,255,.15)`)
  + a soft outer shadow. Skipping the border or the highlight is what makes glass look like
  plain transparency.
- **Depth = tiers, not one blur.** 3 tiers: nav (blur 24, most opaque), cards (blur 16),
  decorative chips (blur 8). All glass at one opacity reads flat.
- **Accessibility risk:** text on glass loses contrast. Rule I'll enforce — body text sits on
  a panel with an opaque-enough fill to hit **WCAG AA 4.5:1**; never text directly on the
  raw gradient.
- **Performance risk:** `backdrop-filter` is GPU-expensive. Caps: max ~8 blurred layers on
  screen at once, no blur on scroll-animated elements, `@media (prefers-reduced-motion)`
  freezes the aurora, `@supports not (backdrop-filter)` falls back to solid tinted panels.

---

## 2. Design direction — **v3 (revised 2026-12-25)**

> **v1** dark indigo, punchy copy. **v2** light, understated, calm — but it read generic,
> the glass was too subtle, and there were no icons.
> **v3** is the brief taken properly: Apple-style material glass, real brand icons,
> denser professional layout, copy with a point of view.

### 2.1 Icons — real brand marks, generated at build time
No hand-drawn logos. [scripts/build-icons.mjs](scripts/build-icons.mjs) pulls 22 marks and
emits an inline SVG sprite ([preview/_sprite.svg](preview/_sprite.svg), 84 KB) that the page
references with `<use href="#i-playwright">`.

| Source | Used for | Why |
|---|---|---|
| `@iconify-json/logos` | 21 marks, full colour | Has Playwright, Azure and Oracle |
| `simple-icons` | JMeter only | Not in the logos set; tinted to brand hex |

**Playwright, Azure DevOps and Oracle are not in simple-icons** — they were removed over
trademark policy. That's why two packages are needed, not one.

Two marks had to be dropped: **Maven** and **Oracle** are logotypes (512×139 and 512×67),
so in a 52px square tile they squash to an illegible smear. They stay as text instead.
**Copilot, GitHub and Apple** are pure black, so they get `filter:invert(1)` on dark tiles —
without it they vanish.

Icons appear in five places: hero core-stack row, the day-to-day marquee, work-card
clusters, the stack grid, and capability headers. Every one sits in an identical 52px
(or 38px) rounded tile — **uniform containers are what separate this from clip-art.**

### 2.2 Material glass — the Apple recipe
v2's `rgba(255,255,255,.62)` + `blur(20px)` read as a plain white card. What macOS actually
does, and what v3 implements:

```
background        rgba(255,255,255,.72)        ← the tint
backdrop-filter   blur(44px) saturate(190%)    ← 44px, not 20px; saturation is the tell
radius            22px
shadow            0 0 0 .5px rgba(9,12,24,.07)       hairline, defines the edge
                  0 1px 1px rgba(9,12,24,.03)        contact
                  0 10px 20px -12px rgba(28,33,74,.22)
                  0 28px 56px -28px rgba(28,33,74,.26)  ← wide + diffuse, never tight
```

The piece that matters most is the **specular edge** — a gradient border, bright at the
top-left, dim at the bottom-right, exactly how light catches a real bevel:

```css
.mat::before{
  content:'';position:absolute;inset:0;border-radius:inherit;padding:1px;
  background:linear-gradient(150deg,var(--spec1),var(--spec2) 38%,var(--spec3) 72%,var(--spec1));
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);
  -webkit-mask-composite:xor;mask-composite:exclude;
}
```
A flat 1px border cannot do this — the edge has to vary around the shape.

Depth comes from **layering**, not more blur: the hero report card sits over a second,
thinner panel (`.behind`) offset up and right.

### 2.3 Tokens
```
LIGHT                                   DARK
wash   #F4F5F9 → #EBEDF5 → #E3E7F1      #09090C → #0E0F14 → #14151C   ← neutral, as Apple does
blobs  #8B9DFF #6FD3E8 #B79BFF  .40     #4F46E5 #0E7490 #7C3AED  .30
mat    rgba(255,255,255,.72)            rgba(255,255,255,.075)
spec   .98 / .30 / .08                  .26 / .07 / .02
txt    #0B0D14  mut #5A6173             #F5F5F7  mut #9B9BA3
acc    #4338CA  fill #4F46E5            #A5B4FC  fill #6366F1
pass   #047857                          #34D399
```

### 2.4 Type
Inter Tight 600/700 for display (tracking −.035em), Inter 400/450 body, IBM Plex Mono with
`font-variant-numeric: tabular-nums` for all figures. Hero clamps 34→51px.

### 2.5 Copy — a point of view, still factual
| v2 (too flat) | v3 |
|---|---|
| "Test automation for fintech and large-scale consumer platforms." | "Test automation for systems where failure is *expensive*." |
| "Capabilities" | "Four areas I own end to end." |
| "Measured outcomes" | "What the automation changed." |
| "The stack" | "Tools I actually ship with." |
| "Where I've worked" | kept — it's right |

---

## 3. Sample pages (wireframes)

### 3.1 Home `/` — v3 section order
```
┌─ glass pill nav ── NM Nikhil Mishra   Work Stack Experience About ☀ Résumé [Contact] ─┐

   ● Open to SDET & AI QA roles · Delhi, India
   Test automation for              ┌─ ░ thin panel behind ░ ──┐
   systems where                    │ ┌ ░ material ░ ────────┐ │
   failure is EXPENSIVE.            │ │ ● ● ●  playwright-   │ │
                                    │ │        report        │ │
   Four and a half years as an      │ │ SPECS FAILED WRK TIME│ │
   SDET across Meta's… MidChains'…  │ │ 128   0      6   41s │ │
                                    │ │ ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ │ │
   [ Selected work ]  [ LinkedIn ]  │ │ ✓ auth.spec.js  842ms│ │
                                    │ └──────────────────────┘ │
   CORE STACK  ▣▣▣▣▣▣  ← icon tiles └──────────────────────────┘

   ── DAY TO DAY  ▣▣▣▣▣▣▣▣▣▣▣▣▣ → scrolling marquee, pauses on hover ──

   SELECTED WORK   "Five clients, four domains."          All work →
   ┌ ▣▣▣  FINTECH ┐ ┌ ▣▣▣  SOCIAL ┐ ┌ ▣▣▣  INTERNAL AI ┐
   │ MidChains    │ │ Meta        │ │ Scalong Org GPT  │  icon cluster +
   │ …            │ │ …           │ │ …                │  metric row per card
   │ 5 flows·Java │ │ 100+·40%    │ │ LLM·4 integr.    │
   └ Case study → ┘ └ Case study →┘ └ Case study →     ┘

   OUTCOMES  "What the automation changed."
   ┌ 100+ │ 40% │ 35–40% │ 12 ┐  each with provenance beneath
   
   THE STACK  "Tools I actually ship with."
   ┌ Automation ▣▣▣▣▣▣ ┐ ┌ Languages & build ▣▣▣▣▣ ┐
   ┌ AI & GenAI ▣▣▣▣   ┐ ┌ API, CI/CD ▣▣▣▣▣        ┐

   CAPABILITIES  "Four areas I own end to end."   2×2, each led by its tool's icon
   EXPERIENCE    "Where I've worked."             timeline rows + tech cluster
   APPROACH      "How I work."                    01/02/03
   CONTACT       glass panel, pill-shaped detail links
   FOOTER        4 cols + certification pills
```

**v3 additions:** the marquee, the stack grid, the experience timeline, metric rows inside
work cards, and certification pills in the footer — density is what reads as professional.

### 3.2 Work `/work`
```
 Page header: "Selected Work" + filter pills [All][Fintech][Social][AI][Banking]
 ┌────────────┬────────────┐   2-col glass case-study cards
 │ MidChains  │ Org GPT    │   each: client · domain · role · duration
 ├────────────┼────────────┤   3 bullet outcomes · tech chips · "Read case study →"
 │ Meta FB/IG │ Bajaj      │
 ├────────────┴────────────┤
 │ Yes Bank (wide card)    │
 └─────────────────────────┘
```

### 3.3 Case study `/work/midchains`
```
 Hero: client, domain, role, dates, tech chips
 ┌ Context ┐ ┌ My role ┐   2-up glass panels
 Challenge → Approach → Outcome  (3 stacked glass sections)
 Glass callout: key numbers
 Prev / Next case study
```

### 3.4 Skills `/skills`
```
 7 glass category panels, chips inside each:
 Automation & Testing · AI & GenAI QA · Languages · API & Backend
 · CI/CD & Reporting · Database & Process · Testing Types
 Right rail: Certifications (6 glass badge rows)
```

### 3.5 Experience `/experience`
```
 Vertical glass timeline, newest first
 ●─ iBOSS Tech Solutions (Scalong) — AI QA Engineer — Jun 2026 – Present
 │   └ nested glass cards: MidChains · Scalong Org GPT
 ●─ Hexaware Technologies — Automation Test Engineer — Jun 2022 – May 2026
 │   └ Meta · Bajaj Healthcare · Yes Bank
 ●─ Education: B.E., Sir M Visvesvaraya Institute of Technology, 2018–2022
```

### 3.6 About `/about`
```
 2-col: portrait in glass frame │ narrative (3 short paras)
 Achievements: 4 glass award cards (Rockstar ×2, Ace of the Quarter, impact)
 Certifications grid · "Beyond testing" strip
```

### 3.7 Contact `/contact`
```
 Glass form card: name / email / message → [Send]
 Side glass card: email, LinkedIn, location, résumé download
 Form posts to Formspree (no backend)
```

---

## 4. Technical plan

**Stack:** Vite + React 19 + TypeScript + Tailwind CSS v4, `react-router` for the 7 routes,
Framer Motion for scroll reveals. Content lives in typed data files
(`src/data/experience.ts`, `projects.ts`, `skills.ts`) so edits never touch JSX.

**Structure**
```
src/
  components/glass/   GlassCard · GlassNav · GlassPanel · Chip · Accordion
  components/sections/ Hero · Metrics · Pillar · WorkGrid · Faq · Cta · Footer
  pages/              Home About Skills Experience Work WorkDetail Contact
  data/               profile.ts experience.ts projects.ts skills.ts faq.ts
  styles/             tokens.css aurora.css
```

**Build order**
1. Scaffold + tokens + aurora background + glass primitives
2. Nav + footer + routing shell
3. Home (hero → metrics → pillars → work → FAQ → CTA)
4. Work + case-study template
5. Skills, Experience, About, Contact
6. Responsive pass (375 / 768 / 1440), reduced-motion, no-backdrop-filter fallback
7. SEO: meta, OG image, sitemap, JSON-LD `Person` schema
8. Lighthouse + axe pass, then a small Playwright smoke suite (your tooling — nav, routes,
   form validation, reduced-motion). I'll write it; you run it.

**Deploy:** static build → Netlify or Vercel, free tier, custom domain optional.

---

## 5. Decisions (confirmed 2026-12-25)

| Question | Decision |
|---|---|
| Stack | **Vite + React + TypeScript + Tailwind v4** |
| Icons | **`@iconify-json/logos` + `simple-icons`**, built to a sprite |
| Contact shown | Email, LinkedIn **and phone** `+91-6202147977` |
| Photo | None — **glass "NM" monogram** mark instead |
| Scope | Core 7 pages **+ Playwright smoke suite + light/dark toggle** |
| GitHub link | Not included (none supplied) |
| Blog | Out of v1 |

### 5.1 Light mode (added to scope)
Glassmorphism is dark-first, so light mode needs a second palette, not an inversion:

```
Light base    #F1F3FF → #E7ECFB (soft lavender wash)
Aurora blobs  same hues, opacity .30 (vs .50 dark)
Glass fill    rgba(255,255,255,.55)   ← more opaque; white glass needs it
Glass border  rgba(255,255,255,.80)
Shadow        0 8px 32px rgba(79,70,229,.14)  ← coloured, not black
Text          #0F172A primary · #475569 muted
Accent        #4F46E5 indigo (the cyan is too pale on light)
```
Every token is a CSS custom property on `:root` / `[data-theme="light"]`, so components
never branch. Toggle lives in the nav, persists to `localStorage`, and defaults to
`prefers-color-scheme`. Both themes get a contrast pass.

### 5.2 Phone number — one caution
Putting `+91-6202147977` in page HTML means scrapers will find it. I'll render it as a
`tel:` link but obfuscate it lightly (assembled in JS on interaction) so it still works for
a human recruiter on mobile while it's not sitting in the raw source. Say the word if you'd
rather it be plain text.

### 5.3 Still worth your call later
- CV says **"4.3+ years"**; Jun 2022 → Dec 2026 is ~4.5. The sample uses 4.5 — tell me if
  you want the CV wording kept verbatim.

---

## 6. Playwright smoke suite (added to scope)
`tests/` at the repo root, Playwright + JS, running against the Vite preview build:
- `nav.spec.js` — every route reachable from the nav, correct `<h1>` per page, 404 route
- `theme.spec.js` — toggle flips `data-theme`, survives reload, respects `prefers-color-scheme`
- `a11y.spec.js` — axe scan on each route, both themes, zero serious/critical violations
- `contact.spec.js` — required-field validation, invalid email rejected, success state
- `responsive.spec.js` — 375 / 768 / 1440, mobile menu opens, no horizontal scroll
- `reduced-motion.spec.js` — `prefers-reduced-motion` stops the aurora animation

I write them; per your setup I won't run the headed suite — you'll get the command.

---

## 7. Not in scope for v1
CMS, backend, blog, i18n, analytics beyond an optional privacy-friendly snippet.


---

## 8. Built — what shipped (2026-12-25)

### 8.1 Glass, fourth pass
v3's material still read as a white card. The cause was not the recipe, it was the
**backdrop**: a near-uniform pastel wash has nothing to refract, so blurring it just
produces white. Three changes fixed it:

1. **Backdrop given real contrast** — four saturated blobs (opacity .44, blur 84px)
   plus a faint 62px mesh grid, so the blur has hard *edges* to smear, not just haze.
2. **Material opened up** — `.72 → .66` in light, with saturation to 215% and a
   brightness lift, so the colour behind actually comes through.
3. **A refractive rim** — `.mat::after` runs a second, lighter backdrop pass masked
   to the edge only, so light bends at the border the way it does through real glass.

First attempt overshot into candy; the hue count came back down and the panels got
their opacity back. See `src/styles/glass.css`.

### 8.2 Fonts — the problem behind three rounds of "revise"
Every preview until this point rendered in a **serif fallback**. The preview pane has
no network, so the Google Fonts link never resolved, and none of the type design was
visible in anything reviewed. Fonts are now self-hosted via `@fontsource`, which also
removes a third-party request and the layout shift that came with it.

### 8.3 Contrast, measured rather than eyeballed
`scripts/axe-report.mjs` and the worst-case maths found four failures — text over the
most saturated part of the backdrop, not the average:

| Token | Was | Now |
|---|---|---|
| light `--fnt` | 2.59:1 ✗ | 4.88:1 |
| dark `--mut` | 3.46:1 ✗ | 5.58:1 |
| dark `--fnt` | 1.89:1 ✗ | 4.69:1 |
| light `--pass` (status pill) | 4.40:1 ✗ | 4.98:1 |
| dark `--acc-fill` (white on button) | 4.46:1 ✗ | 4.92:1 |

Hierarchy between `--mut` and `--fnt` is now carried by size, weight and tracking
rather than lightness, which is better practice anyway.

### 8.4 Bugs the tests caught
- **Five pages had no `h1`** — `SectionHead` always rendered `h2`. It now takes an
  `as` prop and the first heading on every page is the `h1`.
- **Hero overflowed 65px on mobile** — a grid item defaults to `min-width: auto` and
  will not shrink below its content. Same class of bug as the marquee earlier.
- Plus, found while building: floating tiles covering the report rows, the footer
  brand stacking (`.fc a{display:block}` beating `.brand{display:flex}` on
  specificity), and two font faces that were declared but never loaded.

### 8.5 Final state
```
7 routes · 5 case studies · 22 brand icons · 2 themes
68 Playwright tests, 7 specs — all passing in chromium
Build: 382 KB JS (130 KB gzip), 48 KB CSS (9 KB gzip)
```
The icon sprite is ~85 KB of that bundle. If it needs trimming later, splitting the
sprite per route is the obvious first move.

### 8.6 Left for you
- `ENDPOINT` in `src/pages/Contact.tsx` is empty — the form falls back to `mailto:`
  until a Formspree URL is pasted in.
- No GitHub link anywhere (none was supplied).
- The résumé PDF in `public/` is the copy from Downloads as of today.
- Full browser matrix (firefox, webkit, mobile) not run here — chromium only.


---

## 9. Nav bug found by zooming (2026-12-25)

**Reported:** "after zooming in, where did the top nav bar contents go?"

**Cause.** Browser zoom shrinks the CSS viewport, so zooming past ~130% crossed the
`980px` breakpoint — which hid `.nav .links`. There was no replacement menu, so Work,
Skills, Experience and About simply vanished with no way to reach them. Below `560px`
the Résumé button went too.

That fails **WCAG 2.1 SC 1.4.4 (Resize Text)**: content and functionality must survive
200% zoom. Hiding navigation with nothing in its place is a loss of function, not a
responsive adaptation.

**Fix.** A proper menu in `src/components/Nav.tsx`:
- A button that appears exactly when the inline links disappear
- `aria-expanded` / `aria-controls`, Escape to close with focus returned to the button,
  click-outside to close, and auto-close on route change
- Résumé moves into the menu rather than disappearing at 560px
- Contact never leaves the bar

**Three further bugs surfaced while fixing it:**

1. **The menu button showed at desktop too.** `.iconbtn { display: grid }` is declared
   after `.menubtn { display: none }` at equal specificity, so it won. Both rules are now
   scoped to `.nav`.
2. **Page content ghosted through the open menu.** An overlay is not a panel: it sits over
   content rather than over the backdrop. Even at 98.5% alpha the hero headline showed
   through, and nesting a `backdrop-filter` inside the nav's own made it worse. The menu is
   now a solid `--overlay` surface, keeping the specular border and shadow so it still
   belongs to the system.
3. **Menu links were `--mut`**, too weak on a solid surface — now `--txt` at weight 500.

**Covered by `tests/menu.spec.js`** — 10 tests, including one that sets a 640px viewport
to stand in for 200% zoom and asserts every destination is still reachable, and one that
asserts the overlay is fully opaque.


---

## 10. Liquid metal indicator (2026-12-25)

**Reference:** "Liquid Metal Animation" by Rafał Staromłyński
(dribbble.com/shots/26943526). The designer's own description — *"highlights the active
state with a liquid metal animation and movement… a polished, premium feel without being
distracting"* — is a navigation pattern, not a decorative blob, which is why it fits here.

Built from scratch for this site's palette and components. The technique is reproduced,
not the artwork: no assets, icons or layout were taken. Credited in
[LiquidIndicator.tsx](src/components/LiquidIndicator.tsx) and
[liquid.css](src/styles/liquid.css).

### 10.1 Where it went
Two places, both already segmented controls, both driven by one component:
- the **nav**, marking the current page
- the **Work filters**, marking the chosen category

It replaced the flat `--acc-soft` / `--acc-fill` active states.

### 10.2 What makes it read as metal
Three things, and dropping any one of them turns it back into a sliding coloured box:

1. **A layered base** — a vertical gradient with a bright top edge and a dark bottom,
   which is how a convex metal surface actually catches light.
2. **An iridescent rim** — a `conic-gradient` masked to a 2px ring, rotating once every
   7s through brass → white → cool steel → rose → shadow. Animated with `@property
   --lm-angle`, since a raw conic gradient is not interpolatable. This is the single
   detail that reads as *metal* rather than as glass or plastic.
3. **A squash on travel** — the pill's vertical radius flattens to 70% mid-flight and
   settles back, on a slightly overshooting cubic-bezier. That is what says *liquid*.

A specular sweep crosses the face on the same 7s cycle, offset from the rim.

### 10.3 Details that mattered
- The indicator measures `aria-current="page"` or `data-active`, scoped with `:scope >`
  so a nested span cannot be picked up instead of the padded link.
- `.lm-group > *:not(.lm)` — without the `:not`, the z-index rule lifted the indicator
  above the labels and hid them.
- First paint is not animated, only movement between items, or the pill flies in from
  the corner on load.
- `prefers-reduced-motion` stops the rim, the sheen and the squash; the indicator still
  marks the active item, it just moves instantly.
- `@supports not (...)` holds the gradient still where `@property` is unsupported,
  rather than letting it snap.

### 10.4 Fix: the sheen escaped the pill
Reported after the first build — the moving highlight slid out of the button and over
the border.

**Cause.** The specular sweep was animated with `transform: translateX(±30%)`, which on a
79px pill moved it up to **22px** — and `.lm` is `overflow: visible`, so nothing clipped
it. The pseudo-element's own rounded edge ended up sitting on top of the rim.

**Fix.** Move the *gradient*, not the element: `background-size: 300% 100%` with
`background-position` animated instead. A background is always clipped to the element's
own border-radius, so it cannot escape by construction. Adding `overflow: hidden` to
`.lm` would also have worked, but it risked clipping the rim's outer antialiasing, and
the rim is the whole point of the effect.

### 10.5 Covered by `tests/liquid.spec.js`
9 tests: it is `aria-hidden`, it aligns to the active item within 2px, it travels and
lands on the new target, it tracks the route in the nav, the rim angle actually changes
over time, reduced motion disables it, and the active label stays legible. One test
samples the sheen's `transform` four times across its cycle and asserts it never moves —
that regression, encoded.
The full axe suite still passes on every page in both themes.


---

## 11. Collapsed nav, second pass (2026-12-25)

**Reported:** when zoomed, the bar held the logo, the theme icon, Contact and the
hamburger all bunched on the left, with a dead gap across the rest of the bar.

**Fix.** The logo stays hard left and the controls group hard right. Only the page links
and Résumé fold into the menu — **the theme toggle and Contact stay on the bar at every
width**, so neither costs a second tap.

```
wide      [NM  Nikhil Mishra]   Work Skills Experience About  ☀  Résumé  [Contact]
collapsed [NM  Nikhil Mishra]                              ☀  [Contact]  [☰]
menu      Work · Skills · Experience · About · Résumé
```

The right-alignment comes from moving the `margin-left: auto` off `.links` and onto the
first control still on the bar when the links are hidden.

Everything fits at 390px with zero horizontal overflow: sigil, toggle, Contact, button.
An intermediate version put the toggle and Contact inside the menu; that was reverted —
they are frequent enough to deserve the space.

### 11.1 A real bug behind a "flaky" test
`liquid.spec.js › it tracks the current page in the nav` passed alone and failed in the
full run. It was not flakiness: **the indicator measured the active item once and never
again.** Resizing the window, or a webfont swapping in and changing a link's width, left
the pill at a stale position and size.

Fixed with a `ResizeObserver` on the group and its children, plus a reposition once
`document.fonts.ready` resolves. Repositions from those sources are not animated — only
movement between items is.

The lesson: a test that fails only under parallel load is worth reading as a race in the
code before it is written off as a race in the test.

### 11.2 Tests
`menu.spec.js` gained two: the toggle and Contact stay on the collapsed bar, and the logo
and button sit at opposite ends within the bar's padding. `liquid.spec.js` gained one for
re-measuring on resize. `theme.spec.js` gained one asserting the toggle needs no menu on
mobile.

### 11.3 Two flakes, two different causes
Both in `liquid.spec.js`, and worth separating because the lesson differs.

**A bad assumption.** At 390px the filter pills wrap, so "Banking" sits at the *left* of a
second row — the old `expect(end.x).toBeGreaterThan(start.x + 100)` could never hold. It
now asserts the pill moved at all, and landed on the target in **both** axes.

**Fixed sleeps racing a transition.** `await page.waitForTimeout(600)` after a click was
enough on an idle machine and not enough with four workers running. Every one of those is
now `expect.poll` on the real condition — the distance between the pill and its target
falling to ≤2px. A fixed wait encodes a guess about machine speed; a poll encodes the
thing you actually care about.

The nav test also measured before React had mounted, so `locator.evaluate` threw rather
than returning a zero box — hence the unhelpful "timeout waiting on the predicate". It now
waits for the nav to be visible first.

Verified with `--repeat-each=5 --workers=4`: 45/45.

**172 tests pass across chromium and mobile.**


---

## 12. Automation explainer + Apple-grade glass (2026-12-25)

The hero's static report card became an interactive explainer, and the whole
material was rebuilt to read as clear glass rather than frosted plastic.

### 12.1 The explainer
Composition after the reference supplied in the brief: six stages orbiting a live
runner card, joined by dashed wires with travelling packets, the controls **outside**
the card, and the scene tilting with the cursor (each node drifting by its own depth).

Written for someone who has never tested software: every stage has a plain-language
description and a **"by hand" vs "automated"** pair. Underneath, the race —
3 days against 41 seconds — is the argument for automation in one picture.

Below 900px the constellation cannot hold, so it stacks: runner on top, stages as a
list, wires and halo hidden.

### 12.2 Four bugs worth naming
- **Two wires rendered as nothing.** A perfectly horizontal path has a *zero-height*
  bounding box, which makes an `objectBoundingBox` gradient degenerate — Chrome paints
  nothing at all. Fixed with `gradientUnits="userSpaceOnUse"`.
- **Wires stopped short of the card.** The card is `min(430px, 56%)` wide, so its edge
  moves with the viewport and hardcoded viewBox coordinates could never track it. The
  paths are now measured from the real rects via `ResizeObserver`, ending within 2px of
  the card edge.
- **Nodes were an unclickable moving target.** The cursor tilt rotates the whole node
  container, so a node under the pointer never settled. The tilt now holds while the
  pointer is on a card, and the float pauses on hover.
- **Hover cropped the icon tiles.** `translateY(-3px)` pushed them past the marquee's
  `overflow: hidden`. They scale instead — pop out, not up — and the marquee carries
  8px of headroom.

### 12.3 Clear glass, not frosted
The fill was `rgba(255,255,255,.66)`, which reads as white plastic. Apple's controls
let the wallpaper through. Now **.38 light / .085 dark**, with:
- a **continuous bright rim** that never fades out — the defining feature
- an **edge bloom**: the interior brightens toward the border, so the fill blends into
  the rim instead of meeting it at a hard seam
- a top sheen and a floor shade, so the surface curves
- a glow that **follows the cursor**, with a ±3.5° tilt, on every card site-wide
  (one delegated listener in `useCardCursor`, no per-component wiring)

In the light theme, depth cannot come from opacity contrast — white on pale has none.
It comes from a four-layer shadow instead.

`scripts/check-contrast.mjs` now **reads the real tokens out of tokens.css**, so it
cannot drift from what ships. Going clearer cost `--pass` its AA margin; it moved
`#046B4D → #045A40`. All values pass at the worst case.

### 12.4 Also
The footer was a lopsided 2×2 at tablet width; it is now a proper brand block plus
three link columns in a glass panel. The About monogram is clear purple glass at 132px
— an unscoped `.about-id span` rule had been stripping its white and shrinking it to
14px. Location corrected to Delhi throughout.

---

## 13. Lighthouse pass

Report supplied: Performance **79**, Accessibility **98**, Best Practices **100**,
SEO **91**, Agentic Browsing **1/4**.

It was run against `localhost:5173` — the **dev server**. That matters, because four
of the eight performance diagnostics are artefacts of Vite serving unbundled, unminified
ES modules with the React development build:

| Diagnostic | Verdict |
| --- | --- |
| Minify JavaScript — 4,663 KiB | dev only; the build minifies (397 KB / 134 KB gzip) |
| Reduce unused JavaScript — 1,203 KiB | dev only; no tree-shaking before build |
| Minify CSS — 3 KiB | dev only (68 KB / 13 KB gzip shipped) |
| Avoid enormous network payloads — 6,136 KiB | dev only |
| User Timing marks — 9 | React dev-mode instrumentation |

Everything below was reproduced against the **production build** before being fixed.

### 13.1 CLS 0.318 — the one that mattered
Measured 0.436 locally. A **single shift at 106 ms, before first paint**: everything
below the `h1` moved up 40 px. The headline was being laid out in the system sans,
wrapping to three lines, then snapping to two when Inter Tight arrived.

Two fixes, because one is not enough:

- **Preload** the two faces the first paint needs (`inter-tight-latin-700`,
  `inter-latin-400`). The filenames are content-hashed, so a Vite plugin injects the
  tags after the bundle exists. It **throws if the patterns stop matching**, because a
  silently dropped preload would bring the shift back unnoticed.
- **Metric-matched fallback faces**, so a late font cannot move much. `size-adjust` is
  the ratio of advance widths measured at 100 px against Helvetica Neue.

The first attempt at the fallback *still* wrapped to three lines. Two reasons, both
worth recording:
1. The face resolves to Helvetica **Neue** (2459.6), not Helvetica (2451.1) — the
   ratio was 0.35 % out, and this headline sits exactly on a wrap boundary.
2. More important: a face that declares **no weight gets synthetic bold**. The `h1` is
   700, so Chrome smeared the regular glyphs ~4 % wider. There is now a face per weight
   band, with the bold band pointed at the real bold font.

Advance widths now match **exactly** at every weight (2543.0 vs 2543.0 at 700). Even so,
a metric-matched fallback matches *total* advance, not per-word breaks, so it cannot
guarantee an identical line count — the preload is what actually gets CLS to zero, and
the fallback is what keeps the damage small if the font is ever late.

**Result: CLS 0.436 → 0**, and 0.0004 including a full interactive run of the explainer.

### 13.2 SEO 91 — robots.txt, 31 errors
Not a dev artefact. `_redirects` maps `/*` to the app shell, so `/robots.txt` returned
**HTML**, and the crawler parsed a web page as directives. The same was true of
`/llms.txt` and `/.well-known/ard.json`.

`scripts/gen-seo.mjs` now generates `robots.txt`, `sitemap.xml` and `llms.txt` into
`public/`, where real files beat the fallback. The sitemap reads its slugs from
`projects.ts` so it cannot rot. It needs an absolute origin, so it is skipped unless
`SITE_URL` is set rather than filled with a guessed domain.

### 13.3 Agentic Browsing 1/4
`llms.txt` now exists and is served as `text/plain`.

The **ARD manifest is deliberately not added.** Per Chrome's own docs, a missing
manifest is *"not applicable"* and costs nothing, while the HTML-for-JSON response was
read as a **broken** manifest and scored zero. ARD catalogues agentic resources — MCP
servers, A2A agents, agent skills — and this site has none. Inventing a catalogue to
win an experimental audit would be dishonest, so `/.well-known/*` answers 404 instead.
That is enforced in production by `_redirects` **and** by a Vite middleware, so a
Lighthouse run against localhost agrees with the deployed site.

### 13.4 Accessibility 98 — heading order
Lighthouse audited `/` and flagged one skip: the footer's `h4` after an `h2`. The
footer headings are now `h2`, which is safe on every page.

Auditing the other routes found the same class of bug on four more, introduced when the
page title was promoted to `h1` without re-levelling what followed: Work, Skills,
Experience, Contact and WorkDetail all jumped **h1 → h3**. All now run h1 → h2 → h3.

`WorkCard` takes an `as` prop because its correct level is contextual — `h2` under the
work index's `h1`, `h3` under the home page's "Selected work" `h2`.

The CSS was the risk here: six selectors bound font size to the tag name. They are now
`:is(h2, h3)`, which decouples visual hierarchy from document structure — the same
specificity, so nothing else moved. **All 8 routes: one `h1`, zero skips.**

### 13.5 Non-composited animations, and a test that was passing by accident
`node-float` animated **`margin-top`** — layout on every frame, on six nodes, forever.
The race bars animated **`width`**. Both now use `transform`; the bars land on exactly
3 % and 100 %, and the parent clips them to a pill so they need no radius of their own.

This **broke two Playwright tests**, and the reason is worth keeping. Playwright waits
for a stable bounding box *before* it moves the mouse, so the float never pauses in
time. It used to pass because `margin-top` is a layout property and consecutive frames
often quantised to the same position — the tests were relying on the performance flaw.
A composited animation updates every frame at subpixel precision, so it never settles.
Those two tests now set `reducedMotion: 'reduce'`; they test behaviour, not motion. A
new test asserts the float animates `transform` and not `margin`, so this cannot
silently regress.

The remaining non-composited animations are the SVG wire dashes and the liquid-metal
sheen. Both animate properties that have no composited equivalent.

### 13.6 Forced reflow
`useCardCursor` and the explainer's tilt handler both called `getBoundingClientRect()`
on **every `pointermove`**, straight after writing styles — layout thrash. Both now
cache the rect and re-read only when the pointer changes card, or on scroll/resize.

### 13.7 Verified
CLS 0 · contrast all pass · 0 serious axe violations · all 8 routes one `h1` and no
heading skips · `robots.txt` and `llms.txt` served as `text/plain` ·
`/.well-known/*` 404 · SPA routes unaffected.

**Full matrix: 425 passed, 19 skipped, 0 failed** across chromium, firefox, webkit and
mobile — the first firefox/webkit run since the liquid metal, nav menu, automation
explainer, clear glass and monogram work landed. None of those engines surfaced
anything.

The only failure the matrix did find was the new composited-animation test, on mobile:
below 900px the float is deliberately switched off, so the node reports no animation at
all. It now looks the keyframes up by name instead of reading `animationName` off an
element, so it holds at every viewport.

---

## 14. Production readiness, first pass

An audit after the Lighthouse round found fourteen gaps. These are the ones that
needed no account or domain of Nikhil's.

### 14.1 Social preview
Pasting the link into LinkedIn — the main channel for a job-seeking portfolio — gave a
bare URL. There is now a 1200×630 card at `public/og.png`, plus Open Graph and Twitter
tags in `index.html`.

The card is **rendered by Playwright** (`npm run images`), which was already a dev
dependency, from an HTML template with the fonts inlined as data URIs so the render is
deterministic and works offline. It is not wired into `npm run build`: the output only
changes when the design does, and a normal build should not need a browser.

`og:image` must be **absolute** — LinkedIn, X and Slack fetch the card out of band, with
no page context to resolve a relative path against. The build rewrites it from
`SITE_URL`, and warns (without failing) when that is unset.

`canonical` and `og:url` are **injected** by the plugin rather than written in the source
with a placeholder. Vite resolves `link[href]` as an asset, so a literal `href="/"` made
it try to read the project root and the build died with `EISDIR`.

Per-route cards still need prerendering — scrapers do not run JavaScript, so
`usePageTitle` is invisible to them and every route shares the one card. Noted, not done.

### 14.2 Security headers
Written to `dist/_headers` by a build plugin, and served from `dev` and `preview` by the
same plugin so the policy is exercised rather than shipped untested.

The CSP allows **no inline script except the theme-setter**, pinned by `sha256` read back
out of the built HTML so it cannot drift. `style-src` still needs `'unsafe-inline'`:
React writes a style attribute for every `style={{…}}` prop, and the cursor-glow code
sets custom properties the same way.

Verified in the browser — no violations, and the theme-setter still runs
(`history.scrollRestoration === 'manual'` proves it executed).

**`require-trusted-types-for` is deliberately not set.** Lighthouse asks for it, but it
changes how the DOM accepts markup and nothing here has been tested against it. Shipping
it unverified risks a blank page in exchange for a point in an audit.

`/assets/*` is also marked `immutable` for a year, which is safe because the filenames
are content-hashed.

### 14.3 Error boundary
A render error anywhere gave a blank white page. `ErrorBoundary` now wraps the `Routes`
only, so the nav and footer survive and there is always a way out. It is keyed on the
pathname, so navigating away clears it.

### 14.4 Icons
Only `favicon.svg` existed, and it still used the **old** purple gradient from before
the monogram was unified. It now uses the same three `--sigil-*` stops as the rest of
the site, and there is an `apple-touch-icon`, 192/512 PNGs and a web manifest.

### 14.5 The arrow that was never in the font
`→` (U+2192) and `←` (U+2190) are in **neither** the latin nor the latin-ext subset
@fontsource ships. Every "Case study →" was drawing its arrow from whatever system font
had the glyph, at a different weight and baseline from the text beside it. They are now
drawn as inline SVG, sized in `em` so they track the text. The arrows are
`aria-hidden`, so accessible names are unchanged.

### 14.6 Dependencies
`@iconify-json/logos` and `simple-icons` were in `dependencies` but are only read by
`scripts/build-icons.mjs`, which generates `IconSprite.tsx` into source. Moved to
`devDependencies`: the runtime set is now react, react-dom, react-router and the three
fonts. Node is pinned with `engines: >=20.19`.

### 14.7 Still open
Needs Nikhil: a form endpoint (`ENDPOINT` in `Contact.tsx` is still `''`, so the form
falls back to `mailto:`), a domain for `SITE_URL`, and version control — the project is
not a git repository.

Worth doing deliberately: prerendering the 11 routes, which would fix per-route social
cards and per-route meta for scrapers in one go; route-level code splitting (one 397 KB
bundle, 87 KB of it the inlined icon sprite); CI; and trimming the 96 shipped font files
down to the latin subset the content actually uses.

### 14.8 The CSP broke WebKit, and a pipe hid it

The first matrix run after the quick wins reported `289 passed` and **exit code 0**. Both
were misleading, and the second one is the more important lesson: the command ended
`npx playwright test 2>&1 | tail -20`, and a shell pipeline returns the exit status of
the **last** command. `tail` always succeeds. Playwright's real exit code never
surfaced, and `tail -20` cut off the failure list above the summary.

444 tests exist. 289 + 19 skipped = 308, so 136 had failed. All of them in **webkit and
mobile**, which are both WebKit.

The cause was `upgrade-insecure-requests`, added in 14.2. WebKit applies it to
`localhost`; Chromium and Firefox exempt it. On the http preview server it rewrote every
subresource to `https://`, so the stylesheet, the module script and both preloaded fonts
died with a TLS error and React never mounted — which is why the failures read as
"element(s) not found" rather than anything about security.

It is correct over HTTPS and meaningless on a local http server, so it is now emitted
only into `dist/_headers`, never from the dev or preview middleware.

Two things to keep: **never pipe a test command through `tail`** if the exit code
matters, and the reason for serving the headers locally at all was to catch exactly this
— it just needed the whole output to be read.

---

## 15. Instant cursor tilt, and full width

### 15.1 The tilt lagged the cursor
`.mat` eased `transform` over `.35s`. The tilt is driven by `--rx3/--ry3`, which
`useCardCursor` rewrites on every `pointermove` — so the transition was interpolating
between values that already arrive once per frame, and the card chased the pointer
instead of tracking it.

`--mat-tilt-t` is now `0s` while the card is hovered and `.4s` otherwise, so the tilt is
instant under the cursor and still settles rather than snaps when the pointer leaves.

The hover lift shared that transform, so zeroing the duration would have made it snap.
It moved to the separate `translate` property, which keeps its own `.3s` ease. Verified
in the browser: hovered `transform` duration `0s`, `translate` `0.3s`, and `0.4s` again
once the pointer is off.

The same treatment went to the explainer: `--stage-tilt-t` for the scene and
`--node-par-t` for each node's parallax offset.

### 15.2 Full width
`.wrap` and `.nav` were both capped at 1140px. Both now run the full viewport width with
a shared `--gutter: clamp(20px, 3.6vw, 76px)`, so the nav still lines up with the content
beneath it.

The `ch`-based caps are deliberately kept — `.lede` at 62ch, `.hero-copy` at 72ch,
`.shead p` at 54ch. Those are reading measure, not layout: a 1900px line of body copy is
unreadable no matter how much room there is.

One consequence worth knowing: the two-column grids now stretch rather than multiply, so
on a very wide monitor the stack cards carry a lot of empty space. Using the width
properly would mean a third column past ~1600px, which is a design change rather than a
width change, so it is not done.

### 15.3 Verified
**425 passed, 19 skipped, 0 failed, exit 0** across chromium, firefox, webkit and mobile
— 444 tests, all accounted for.

### 15.4 Wide-screen columns
Past 1500px the two-column grids were two very wide cards rather than a layout, so a
wide tier fills the row instead: 4 stack groups and 4 capability cards land on one row,
5 case studies go 3 + 2. Column counts are chosen per grid so none strands a single card
on a row of its own — `.how` had already been doing that, 4 approach items in 3 columns.

The trap was `.caps`. It is a card grid on Home and Skills, but on About it is the
monogram beside the narrative and on Contact it is the form beside the contact details.
A blanket rule would have broken both pages. Those card grids now carry `.cards`, and
only `.caps.cards` gets the wide tier.

Verified at 1900px: About and Contact still 2 columns, `.sgrid` / `.caps.cards` / `.how`
at 4, `.work.two` at 3, no horizontal overflow. At 1440px every grid is back to its
original count, so the tier does not touch the width the tests run at.

### 15.5 Tilt broke on inner icons
Crossing an icon inside a card snapped that card flat. `useCardCursor` resolved a single
innermost match from `.mat, .fnode, .wcard, .tile`, so moving onto a `.tile` read as
"different card", cleared the parent's `--rx3/--ry3` and started over.

There are now two targets per move: the **card** owns the tilt and its own glow, and a
`.tile` inside it owns only its glow. Tiles never tilted anyway — nothing in `.tile`
reads `--rx3/--ry3` — so nothing is lost. Verified by dispatching pointer moves across
the boundary: the card's tilt keeps updating (`1.75deg` → `-2.84deg`) instead of
clearing, and the tile's glow clears when the pointer leaves it.

### 15.6 The skills grid looked half-empty
Seven categories holding between 3 and 13 chips, in a grid that stretches every card to
the tallest in its row, left cards that were mostly blank.

Two changes, both driven by the content rather than a hand-written layout:

- **`packSkillCards()`** pairs any category too small to fill a card. Programming
  languages and Database & process now share one, with a rule between the halves.
- Cards are **ordered heaviest first**, so a row groups cards of similar height.

The size metric is deliberately *not* the chip count. Six one-word chips wrap onto two
lines while six sentence-long ones take six, so it counts characters plus a constant per
chip. Switching the metric moved the worst-filled card from 42% to 53% and tightened the
second row from 98/69/88 to 69/98/69.

The grid is 3 columns at wide rather than the 4 used for the icon groups: these cards
hold wrapped chips, and a wider card wraps them into fewer lines, which is what keeps the
row heights close.

Row heights are now uniform (338/338/338 and 205/205/205). What is left is inherent —
"AI & GenAI testing" holds roughly three times the content of the next category, and
evening that out would mean editing the content, not the layout.

### 15.7 Two a11y failures that were not failures
`/` timed out twice at 30s in chromium while other routes passed in 13s. Not a
regression: the machine was at load average 28.9, almost all of it Chrome and the Claude
app, and `/` is the heaviest route because it carries the explainer. Re-run on an idle
machine the same scans take **2.0s and 2.5s**.

Worth remembering before chasing a timeout as a bug: check the load first.

### 15.8 Verified
**111 chromium tests, exit 0.** The full four-browser matrix has not been re-run since
§15.4 — at Nikhil's request it is no longer run after every change.

### 15.9 An inch narrower
`--gutter` grew by 48px a side, so the page sits a full inch narrower overall (1in is
96 CSS px by definition). Measured at 1900px: content 1763 → **1667px, exactly 96px**.

It ramps in between 900px and 1200px rather than switching on at a breakpoint. Applied
as a step it removed 96px of content the instant the window crossed 900px, which reads
as the page flinching while you drag the window edge. Below 900px it resolves to 0, so a
phone keeps its original 20px gutter — half an inch a side would eat a third of a 375px
screen.

### 15.10 The wordmark
"Nikhil Mishra" beside the monogram: 14.5px → 16.8px, and letter-spacing from −.02em to
+.022em so it reads as opened out rather than tight.

The 3D is two solid shadow steps plus a soft cast, in **brand purple** rather than grey —
tied to the monogram, which is what makes it read as extruded instead of blurred. Two
token sets, because an extrusion that looks raised on a pale background looks like a
smudge on a dark one: `--wm-1/-2/-sh` resolve per theme.

Sized in `em`, so the footer's larger `.brand` scales with it. The mobile
visually-hidden rule still wins on specificity, so the nav keeps its accessible name on
a phone.

### 15.11 Verified
**111 chromium tests, exit 0**, in 40.6s on an idle machine — against 2.8m and 4.5m for
the same suite earlier, which is the load effect from §15.7 in one number. Contrast all
pass. Full matrix still not re-run since §15.4.

### 15.12 Filling the nav
Full width left the name and the links marooned at opposite ends of a 1667px bar with a
**688px void** between them. Three changes, in order of how much they actually helped:

1. **A tagline.** `profile.role` now sits after the brand behind a hairline rule. It
   fills the gap with something worth reading rather than padding, and it is the one
   piece of context a visitor landing on any inner page would otherwise have to infer.
   Hidden below 1180px, where the bar is tight.
2. **Centred links.** `.nav .links` went from `margin-left: auto` to `margin: 0 auto`,
   so the free space splits evenly either side instead of piling into one gap. This did
   most of the work: the 688px void became two gaps of 347px and ~340px, and the bar
   reads as three zones rather than two clusters at the ends. The controls after it
   still sit flush right, because auto margins only absorb what is left over.
3. **Links opened out** — 14px/13px padding to 14.5px/16px, gap 2px to 4px.

The wordmark went up again: 16.8px → **19.4px**, tracking .022em → .055em.

Checked at 1900, 1440, 1180, 1000 and 375px: no nav or page overflow at any of them, the
tagline drops out below 1180, the links collapse into the menu below 980, and the brand
keeps its accessible name on a phone.

### 15.13 Verified
**111 chromium tests, exit 0** (32.6s). Full matrix still not re-run since §15.4.

### 15.14 Liquid-glass lettering, and a 1.5px misalignment
The first extrusion put every shadow **below** the glyph, which reads as a printing
error rather than a raised surface. The recipe now runs top to bottom: a specular edge
*above* the glyph, a tight contact edge below it, a short step of depth, then an ambient
cast. The highlight above is the layer that sells it.

Both themes carry their own values — light uses a 92% white highlight over a purple
contact edge, dark drops to 30% white over black with the purple moved into the depth
step. An extrusion tuned for a pale background turns to mud on a dark one.

The role tagline gets the same recipe dialled down to two layers: at 15px a full
extrusion closes up the counters. Weights went up on both — name to 700, role to 500 —
and the role moved to the display face at 15px so it reads as part of the same lockup.

**The alignment was real, and measurable.** The nav centres each item's box, but a
centred box only centres the *baseline* when ascent and descent are symmetrical. At
these sizes the name's baseline sits (19−5)/2 = 7px below its box centre and the role's
(15−4)/2 = 5.5px, so the role rode **1.49px high**. A 1.5px correction takes the measured
delta to **exactly 0**.

### 15.15 Verified
**111 chromium tests, exit 0** (31.9s). Contrast all pass. Full matrix still not re-run
since §15.4.

### 15.16 The sweep moved onto the glyphs
The first version was one band crossing the whole lockup. It was the wrong read: the
light should ride the letterforms, not wash the bar.

Each of the three — monogram, name, role — now carries a copy of its own text,
positioned exactly over the original, filled with a moving gradient and clipped to the
glyphs by `background-clip: text`. The original keeps its colour and its 3D shadows
underneath; only the copy lights up. The copies are `aria-hidden`, so nothing is
announced twice, and they are sized by inheritance so the two layers cannot drift apart
(measured offset: 0px on all three).

Two things that bit on the way:

- The role's copy landed **17px off**, sitting beside the divider rather than on the
  text. An absolutely positioned child resolves against the **padding box**, and
  `.nav-role` carries `padding-left: 17px`. It now has an inner span as its own
  positioning context.
- The monogram's letters are white on purple, so a white sweep over them was invisible.
  The glyphs sit at 88% white and the sweep lifts them to full white as it crosses.

Slowed to **12s** (the sweep itself is about 3s of that; the rest is the pause before it
comes round again — fast reads as a flash) and **staggered by 600ms**, so the light
travels monogram → name → role rather than all three lighting at once. Verified as three
independent animations: background-position read −13%, 49% and 135% in the same frame.

### 15.17 The nav group moved right
`margin: 0 auto` on the links was centring them and leaving a gap before the controls.
The links now sit **inside** the right-hand group, which the theme toggle leads — the
toggle moved ahead of them in the DOM too, so tab order still matches reading order. The
auto margin lives on the toggle, so all free space collapses into one gap ahead of the
group. Spacing is an even 14px throughout (was 6px), and the group is 620px wide.

**The trade-off is worth stating plainly:** right-aligning everything does not remove the
empty space, it relocates it. The gap between About and the toggle is gone, but there is
now 563px between the tagline and the group. On a 1667px bar with nine items, the only
ways to remove it entirely are to spread the items across the full width or to stop the
bar being full width.

### 15.18 Five failures that were not failures, again
An a11y run reported `5 failed`, all timeouts at 37–39s on routes that normally scan in
2s, with the whole suite taking 4.4m against 32s. Load average was 19 with Chrome at
110% and the Claude app at 93%. Re-run on the same code once the machine settled:
**111 passed, exit 0, 44.8s, zero timeouts.**

Second time this has happened. Check the load before reading a timeout as a regression.

### 15.19 Verified
**111 chromium tests, exit 0.** Contrast all pass. Full matrix still not re-run since
§15.4.

---

## 16. The nav, the toggle and the menu

### 16.1 The 250% zoom bug was mine
Contact spilled past the rounded end of the bar at 250% zoom, with the inline links
still showing at a width where they should have folded away.

Cause: removing the résumé button from the nav, I deleted one line out of a CSS selector
list. The rule had been

```css
.nav .links,
.nav .resume-btn { display: none; }
.nav .theme-icon { margin-left: auto; }
```

Deleting the middle line merged the first selector into the next rule, so `.nav .links`
quietly inherited `margin-left: auto` instead of `display: none`. **Never delete a line
from a selector list without reading the line after it.**

The existing zoom test only checked that the menu opens, which this sailed straight
past. There are now three geometry tests — 950px, 760px and 475px, standing in for 200%,
250% and 400% — asserting that nothing starts before the bar or spills past it, that the
bar does not scroll its own contents, and that the page gains no horizontal scrollbar.

### 16.2 The toggle
After Roman Klčo's Dribbble piece. Worth being plain about what that is: a **Blender
render**, as its own caption says. There is no source to take, and raytraced reflections,
depth of field and emissive materials do not exist in CSS — nor would a 45° camera angle
sit in a nav bar. What is reproducible is the idea: a recessed channel, a raised knob,
and the mode spelled out in glowing type inside it. Built from gradients, inset shadows
and a small `rotateX` that opens up on hover — without the tilt the inset shadow just
reads as a flat groove.

Two accessibility problems came out of it, and only one of them axe could see:

- **`label-content-name-mismatch`, serious.** The track reads DARK but the accessible
  name was only "Switch to light appearance". A voice-control user saying "click DARK"
  would match nothing. The name now leads with the state: "Dark mode. Switch to light
  appearance".
- **The light-mode word measured 1.28:1.** White on a pale track, readable only because
  of its own glow. axe missed it because it skips contrast over a gradient. The
  reference gets away with white because there it is an emissive material on a mid-blue
  body. Engraved instead — dark slate with a light edge beneath, 7.4:1 at the darkest
  end of the track and 9.6:1 at the lightest. The dark half keeps the amber glow at
  10.8:1.

### 16.3 The menu card
Adapted from Uiverse.io by nazar-gavrylyk (MIT), credited in both the stylesheet and
`MenuIcons.tsx`. Structure kept: grouped lists, hairline separators, the 8/10px rhythm,
the slide on hover, the accented final group. Changed: every colour comes from theme
tokens so it works in both appearances, and every class is scoped — `.card`, `.list`,
`.element` and `.label` would each have collided with something already here.

The groups are sliced from `LINKS`, so the bar and the menu cannot disagree about what
the pages are. The panel keeps its solid `--overlay`: it sits over page content rather
than the backdrop, and anything translucent let the headline ghost through.

Résumé is off the nav entirely rather than folded into the menu — keeping it there would
have meant it existed on a phone and not on a desktop. It is still in the footer, on the
experience page and on the contact page, and a test now holds that.

### 16.4 Verified
**115 chromium tests, exit 0** (44.1s), zero timeouts. Contrast all pass. Full matrix
still not re-run since §15.4.

### 16.5 The menu panel, and a transparency that could not be
Narrowed from a full-width bar to a **236px panel**, hanging from the right under the
hamburger that opens it, with a short 3D settle on open — it tips forward on its top
edge and drops into place, transform and opacity only, replayed each time because the
panel is `display: none` while closed.

Getting it glassy took three goes and the finding is worth keeping:

1. At `rgba(255,255,255,.74)` with `backdrop-filter: blur(30px)` the hero headline read
   straight through it — and **sharp, not blurred**. A nested backdrop-filter inside the
   nav's own establishes a new backdrop root, so it never filtered the page behind.
2. Painting the panel solid red with the filter removed proved the stacking was fine —
   fully opaque. So the filter was the problem, not z-index.
3. Removing it and raising the tint to `.94` **still** was not enough. Six percent of a
   44px bold headline is plenty to read.

The base is opaque now. The glass is the specular rim, the top sheen and the layered
shadow — which is how the light theme gets its depth everywhere else on this site, so it
is consistent rather than a compromise. Second time nested backdrop-filter has caused
trouble here; the first was the original ghosting fix in §12.

### 16.6 A third round of load-induced failures
`5 failed`, all timeouts at 40–45s, suite at 5.0m. Load average **33.7**. The same spec
re-run serially moments later: **16 passed in 28.9s**, individual scans at 1.1s rather
than 43s.

That is three times now. The rule for this project: a timeout in a11y.spec is a load
reading, not a regression, until the load has been checked.

### 16.7 Verified
**115 chromium tests** — 110 in the loaded run plus the 5 a11y that pass clean on an idle
machine. No functional failures. Contrast all pass.

---

## 17. QA pass

A sweep for what the suite did not already cover. Four real defects, three flaky tests
and one miscalibrated timeout.

### 17.1 What was clean
Nine routes audited in-browser: no console errors, no duplicate ids, no nameless links
or buttons, no external link missing `rel="noopener"`, no broken sprite references, no
horizontal overflow. Résumé serves as `application/pdf`. Form fields carry labels,
`autocomplete`, `aria-invalid` and `aria-describedby` wired to their error messages.

Two findings were **verified and discarded** rather than reported: the closed menu's
links looked focusable (they are inside a `display:none` panel — children report their
own computed display), and every control looked to have no focus ring (a scripted
`.focus()` never sets `:focus-visible`). Checking before reporting mattered.

### 17.2 Form fields had no visible keyboard focus — WCAG 2.4.7
`.field input:focus` set `outline: none` and replaced it with a 3px ring at
`--acc-soft`, about 12% alpha. Because it sat on `:focus` with higher specificity it
also cancelled the global `:focus-visible` outline, so tabbing through the contact form
gave essentially no indication of where you were.

Fixed by restoring a real outline on `:focus-visible` while keeping the soft ring for
mouse focus. The toggle also suppresses its own outline so its track does not draw a
second one.

The regression test clicks first, then tabs — a scripted `.focus()` never sets
`:focus-visible`, so a test built on one passes without proving anything.

### 17.3 The contact form claimed messages were sent when they were not
With no endpoint configured, submitting handed the visitor a `mailto:` draft and then
reported **"Thanks — your message is on its way."** Nothing had been sent. On a machine
with no mail client configured nothing opens at all, so the enquiry was lost in silence
while the visitor believed it had arrived.

For a job-hunting site that is the worst failure available. There is now a separate
`drafted` state that says the message still has to be sent from the mail app, offers the
address directly if nothing opened, and lets them retry.

### 17.4 No way to send a second message
After a successful send the thanks message *replaced* the submit button, so a blank form
needed a page reload. There is now a reset. The drafted state keeps its values
deliberately — the mail app may never have opened — so clearing those is the visitor's
choice, via "Start over".

### 17.5 A sitemap pointing at a domain that does not exist
Building once with a placeholder domain wrote `public/sitemap.xml` full of
`nikhilmishra.example` URLs, and it persisted — every later build copied it into `dist`.
Deploying would have shipped a sitemap for someone else's host, which is worse than
having none.

The generator only *skipped* the sitemap without `SITE_URL`; it now *deletes* a stale
one. Verified in both directions.

### 17.6 Three flaky tests, none of them a site bug
All had the same shape: take two samples a fixed interval apart and assert they differ.
Under four projects in parallel two samples can land on the same value and fail a page
that is working. The nav indicator, the sheen's `background-position` and the rim's
`--lm-angle` now poll the real condition.

A clean Firefox run was instrumented to be sure: the indicator tracks the active link at
**delta 0** through the entire font load. The tests were measuring timing, not behaviour.

Three fixed waits remain and are now commented as deliberate — they assert that
*nothing* happened, where `expect.poll` would succeed on its first read and prove
nothing. That is a trap, because replacing a timeout with a poll looks like an obvious
cleanup.

### 17.7 The a11y timeout was wrong, four times over
Ten chromium axe scans failed at 35-46s against the default 30s, at load average 52. The
same scans take 1-2s idle. This had already happened three times and been correctly
diagnosed as load each time — but a test that fails whenever the machine is busy is
miscalibrated, not unlucky, and a suite that cries wolf teaches people to ignore it.

The scans now get 90s, with the measurements recorded next to the number.

### 17.8 Verified
**Two consecutive full-matrix runs, both 451 passed / 21 skipped / 0 failed / 0
timeouts.** chromium 118, firefox 117, webkit 115, mobile 101. This is the first clean
matrix since the liquid-metal work, and the first time firefox and webkit have seen the
nav, toggle, menu and shimmer changes.
