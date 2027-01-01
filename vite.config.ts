import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/** Where scripts/api-dev.mjs listens. Keep in step with playwright.config.js. */
const API_TARGET = 'http://localhost:8888'

/**
 * Preloads the two font files the first paint actually needs: the display face
 * the h1 is set in, and the body face. @fontsource ships `font-display: swap`,
 * so without this the browser lays the page out in the fallback and reflows
 * when the real font lands. Preloading puts both in hand before first layout,
 * leaving `swap` with nothing to swap.
 *
 * The filenames are content-hashed, so they can only be named after the bundle
 * is generated — hence a plugin rather than a static tag in index.html.
 */
function preloadCriticalFonts(): Plugin {
  const critical = [
    /inter-tight-latin-700-normal-[^.]+\.woff2$/,
    /inter-latin-400-normal-[^.]+\.woff2$/,
  ]
  return {
    name: 'preload-critical-fonts',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml(html, ctx) {
      const files = Object.keys(ctx.bundle ?? {}).filter(f => critical.some(re => re.test(f)))
      if (files.length !== critical.length) {
        // A rename upstream would silently drop the preloads and the shift
        // would quietly come back, so fail the build instead.
        throw new Error(
          `preload-critical-fonts: expected ${critical.length} font files, matched ${files.length}` +
          ` (${files.join(', ') || 'none'}). Update the patterns in vite.config.ts.`,
        )
      }
      return {
        html,
        tags: files.map(f => ({
          tag: 'link',
          attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${f}`, crossorigin: '' },
          injectTo: 'head-prepend' as const,
        })),
      }
    },
  }
}

/**
 * Answers 404 for anything under /.well-known/ that is not a real file.
 *
 * Production does this through public/_redirects, but neither the dev server
 * nor vite preview reads that file, so without this they would answer the app
 * shell and a Lighthouse run against localhost would disagree with the deployed
 * site. Lighthouse fetches /.well-known/ard.json: 200 text/html reads as a
 * broken agent manifest and scores zero, whereas a 404 is correctly reported as
 * "not applicable". This site publishes no agentic resources (no MCP servers,
 * no agent skills), so 404 is the honest answer.
 */
function wellKnown404(): Plugin {
  const mw = (
    req: { url?: string },
    res: { statusCode: number; end: (body: string) => void },
    next: () => void,
  ) => {
    if (req.url?.startsWith('/.well-known/')) {
      res.statusCode = 404
      res.end('Not found')
      return
    }
    next()
  }
  return {
    name: 'well-known-404',
    configureServer(server) { server.middlewares.use(mw) },
    configurePreviewServer(server) { server.middlewares.use(mw) },
  }
}

/**
 * Writes dist/_headers for Netlify, and serves the same headers from dev and
 * preview so the policy is actually exercised rather than shipped untested.
 *
 * The CSP allows no inline script except the theme-setter in index.html, which
 * is pinned by hash — read back out of the built HTML, so it cannot drift from
 * what ships. `style-src` still needs 'unsafe-inline': React writes style
 * attributes for every `style={{…}}` prop, and the cursor-glow code sets custom
 * properties the same way.
 *
 * Deliberately NOT set: require-trusted-types-for. Lighthouse asks for it, but
 * it changes how the DOM accepts markup and nothing here has been tested
 * against it; shipping it unverified risks a blank page for a point in an audit.
 */
function securityHeaders(): Plugin {
  let outDir = 'dist'

  const policy = (scriptHashes: string[], https: boolean) => [
    "default-src 'self'",
    "base-uri 'none'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    `script-src 'self' ${scriptHashes.join(' ')}`.trim(),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    // Add the form endpoint's origin here when the contact form is wired up.
    "connect-src 'self'",
    // Only over HTTPS. WebKit applies upgrade-insecure-requests to localhost
    // too -- Chromium and Firefox exempt it -- so on the http preview server it
    // rewrote every subresource to https and they all died on TLS, taking the
    // whole app down in webkit and mobile while the other two looked fine.
    ...(https ? ['upgrade-insecure-requests'] : []),
  ].filter(Boolean).join('; ')

  const common = [
    'X-Content-Type-Options: nosniff',
    'X-Frame-Options: DENY',
    'Referrer-Policy: strict-origin-when-cross-origin',
    'Cross-Origin-Opener-Policy: same-origin',
    'Permissions-Policy: camera=(), microphone=(), geolocation=()',
  ]

  const inlineHashes = (html: string) =>
    [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)]
      .map(m => `'sha256-${createHash('sha256').update(m[1], 'utf8').digest('base64')}'`)

  return {
    name: 'security-headers',
    configResolved(cfg) { outDir = cfg.build.outDir },

    // dev + preview: same policy, minus HSTS (pointless over http)
    configureServer(server) { server.middlewares.use(serve) },
    configurePreviewServer(server) { server.middlewares.use(serve) },

    writeBundle() {
      const file = resolve(outDir, 'index.html')
      const hashes = inlineHashes(readFileSync(file, 'utf8'))
      if (!hashes.length) {
        throw new Error('security-headers: no inline script found in index.html — the CSP hash ' +
          'list would be empty. If the theme-setter was removed, drop this check.')
      }
      // vercel.json carries the same policy, but Vercel reads it from the repo
      // rather than from the build output, so it cannot be generated here — it
      // has to be committed. A stale hash there means every script on the
      // deployed site is blocked, and nothing would say so until the page was
      // opened. Fail the build instead.
      const vercelPath = resolve('vercel.json')
      try {
        const vercel = readFileSync(vercelPath, 'utf8')

        // Vercel validates vercel.json against a strict schema and rejects any
        // property it does not know. When it does, the build fails and the
        // previous deployment stays live — so the site looks fine while serving
        // stale code with none of these headers. A stray "comment" key cost one
        // deploy exactly that way. JSON has no comments; explanations go in the
        // README.
        const ALLOWED = {
          root: ['$schema', 'buildCommand', 'outputDirectory', 'framework', 'rewrites',
                 'redirects', 'headers', 'cleanUrls', 'trailingSlash', 'functions', 'regions'],
          rewrite: ['source', 'destination', 'has', 'missing'],
          header: ['source', 'headers', 'has', 'missing'],
        }
        const config = JSON.parse(vercel) as Record<string, unknown>
        const stray = (obj: object, allowed: string[], where: string) =>
          Object.keys(obj).filter(k => !allowed.includes(k)).map(k => `${where}.${k}`)

        const problems = [
          ...stray(config, ALLOWED.root, 'vercel.json'),
          ...(config.rewrites as object[] ?? []).flatMap((r, i) =>
            stray(r, ALLOWED.rewrite, `rewrites[${i}]`)),
          ...(config.headers as object[] ?? []).flatMap((h, i) =>
            stray(h, ALLOWED.header, `headers[${i}]`)),
        ]
        if (problems.length) {
          throw new Error(
            `vercel.json has properties Vercel's schema does not allow: ${problems.join(', ')}. ` +
            'Vercel rejects the whole file, the deploy fails, and the previous build stays live.',
          )
        }

        if (!hashes.every(h => vercel.includes(h))) {
          throw new Error(
            'vercel.json\'s Content-Security-Policy does not contain the inline ' +
            `script hash this build produced (${hashes.join(' ')}). Update it, or ` +
            'the deployed site will block its own theme-setter.',
          )
        }
      } catch (err) {
        // Missing file is fine: a Netlify-only checkout has no vercel.json.
        if ((err as { code?: string }).code !== 'ENOENT') throw err
      }

      writeFileSync(resolve(outDir, '_headers'), [
        '/*',
        `  Content-Security-Policy: ${policy(hashes, true)}`,
        '  Strict-Transport-Security: max-age=63072000; includeSubDomains; preload',
        ...common.map(h => `  ${h}`),
        '',
        '# Content-hashed by the build, so they can never go stale.',
        '/assets/*',
        '  Cache-Control: public, max-age=31536000, immutable',
        '',
      ].join('\n'))
    },
  }

  function serve(
    _req: unknown,
    res: { setHeader: (k: string, v: string) => void },
    next: () => void,
  ) {
    // The dev server rewrites index.html on the fly, so hash the source copy.
    let hashes: string[] = []
    try { hashes = inlineHashes(readFileSync(resolve('index.html'), 'utf8')) } catch { /* ignore */ }
    res.setHeader('Content-Security-Policy', policy(hashes, false))
    for (const h of common) {
      const i = h.indexOf(': ')
      res.setHeader(h.slice(0, i), h.slice(i + 2))
    }
    next()
  }
}

/**
 * Rewrites the social and canonical URLs in index.html from relative to
 * absolute, using SITE_URL.
 *
 * They are written relative in the source so the file stays readable and
 * editable, but LinkedIn, X and Slack all reject a relative og:image — they
 * fetch the card out of band, with no page context to resolve it against. If
 * SITE_URL is not set the build warns rather than failing, because everything
 * else still works without a domain.
 */
/**
 * Writes a real HTML file per route, each with its own <head>.
 *
 * Social crawlers do not run JavaScript. LinkedIn, X, Slack and WhatsApp fetch
 * the URL, parse the <head> out of the bytes they get back, and stop. A SPA
 * answers every path with the same index.html, so every link to this site —
 * including a specific case study — previewed as the homepage card. Updating
 * the tags from React is invisible to them; the tags have to already be in the
 * document served at that path.
 *
 * Only the head differs. The body stays the same app shell, so there is no
 * second rendering path to keep in step with the real one and nothing can go
 * stale except the copy in scripts/route-meta.mjs, which reads the project
 * list from the same file the app renders.
 *
 * Vercel checks the filesystem before it applies a rewrite, so dist/work/index.html
 * is served for /work and the SPA fallback in vercel.json never sees it.
 */
function prerenderRoutes(): Plugin {
  const site = (process.env.SITE_URL || process.env.DEPLOY_PRIME_URL || process.env.URL || '')
    .replace(/\/+$/, '')

  const esc = (v: string) =>
    v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

  return {
    name: 'prerender-routes',
    // No `apply: 'build'`. Build-only plugins are not loaded by `vite preview`,
    // which is exactly where the parity middleware below has to run. The two
    // hooks are mode-specific on their own: closeBundle only fires on a build,
    // configurePreviewServer only on a preview.
    enforce: 'post',

    /**
     * `vite preview` rewrites every extensionless path to the root index.html,
     * so without this it would answer /work with the homepage head and the
     * prerendering would look broken locally while working in production —
     * or, worse, look fine locally after someone "fixed" it the wrong way.
     *
     * Vercel checks the filesystem before applying a rewrite, which is what
     * makes the real thing work. This mirrors that one rule, and runs before
     * Vite's fallback because it is registered in the pre hook.
     */
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = (req.url ?? '/').split('?')[0]
        if (path === '/' || path.includes('.')) return next()
        const file = resolve('dist', path.replace(/^\/|\/$/g, ''), 'index.html')
        if (!existsSync(file)) return next()
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end(readFileSync(file))
      })
    },
    async closeBundle() {
      const outDir = resolve('dist')
      const shell = readFileSync(resolve(outDir, 'index.html'), 'utf8')
      const { routeMeta, cardFile } = await import('./scripts/route-meta.mjs')

      for (const r of routeMeta()) {
        const title = esc(r.title)
        const desc = esc(r.description)

        // Each swap is checked. A silent miss would ship a page whose card
        // still says something else, and nobody looks at their own OG tags.
        const swaps: [RegExp, string][] = [
          [/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`],
          [/(<meta name="description" content=")[^"]*(")/, `$1${desc}$2`],
          [/(<meta property="og:title" content=")[^"]*(")/, `$1${title}$2`],
          [/(<meta property="og:description" content=")[^"]*(")/, `$1${desc}$2`],
          [/(<meta name="twitter:title" content=")[^"]*(")/, `$1${title}$2`],
          [/(<meta name="twitter:description" content=")[^"]*(")/, `$1${desc}$2`],
        ]
        // The card image too. Relative if there is no site URL — the build
        // already warns about that, and a wrong absolute URL is worse than a
        // relative one.
        const card = `${site}/${cardFile(r.path)}`
        swaps.push(
          [/(<meta property="og:image" content=")[^"]*(")/, `$1${card}$2`],
          [/(<meta name="twitter:image" content=")[^"]*(")/, `$1${card}$2`],
          [/(<meta property="og:image:alt" content=")[^"]*(")/, `$1${esc(r.title)}$2`],
        )

        if (site) {
          const url = `${site}${r.path}`
          swaps.push(
            [/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`],
            [/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`],
          )
        }

        let html = shell
        for (const [re, to] of swaps) {
          if (!re.test(html)) throw new Error(`prerender-routes: no match for ${re} on ${r.path}`)
          html = html.replace(re, to)
        }

        if (r.path === '/') {
          writeFileSync(resolve(outDir, 'index.html'), html)
          continue
        }
        const dir = resolve(outDir, r.path.replace(/^\//, ''))
        mkdirSync(dir, { recursive: true })
        writeFileSync(resolve(dir, 'index.html'), html)
      }
    },
  }
}

function absoluteSocialUrls(): Plugin {
  // Netlify supplies URL and DEPLOY_PRIME_URL, so this needs no configuring;
  // SITE_URL overrides them for a custom domain or a local build.
  const site = (process.env.SITE_URL || process.env.DEPLOY_PRIME_URL || process.env.URL || '')
    .replace(/\/+$/, '')
  const targets: [RegExp, string][] = [
    [/(<meta property="og:image" content=")\/og\.png(")/, '/og.png'],
    [/(<meta name="twitter:image" content=")\/og\.png(")/, '/og.png'],
  ]
  return {
    name: 'absolute-social-urls',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml(html) {
      if (!site) {
        this.warn('No site URL: og:image stays relative and link previews will not ' +
          'render. Netlify supplies URL automatically; elsewhere set SITE_URL.')
        return html
      }
      let out = html
      for (const [re, path] of targets) {
        if (!re.test(out)) throw new Error(`absolute-social-urls: could not find ${re}`)
        out = out.replace(re, `$1${site}${path}$2`)
      }
      // Injected rather than rewritten: Vite resolves link[href] as an asset, so
      // a placeholder href="/" in the source makes it try to read the project root.
      return {
        html: out,
        tags: [
          { tag: 'link', attrs: { rel: 'canonical', href: `${site}/` }, injectTo: 'head' as const },
          { tag: 'meta', attrs: { property: 'og:url', content: `${site}/` }, injectTo: 'head' as const },
        ],
      }
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    preloadCriticalFonts(),
    absoluteSocialUrls(),
    wellKnown404(),
    securityHeaders(),
    prerenderRoutes(),
  ],
  // /api is served by Netlify Functions in production. Locally it is
  // scripts/api-dev.mjs, which mounts the very same handlers — proxied here so
  // the app talks to a real endpoint in dev and in the browser tests, rather
  // than to a stub that could drift from it.
  server: { port: 5173, proxy: { '/api': API_TARGET } },
  preview: { proxy: { '/api': API_TARGET } },
})
