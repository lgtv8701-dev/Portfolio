# Backend plan

## 0. First, the question worth asking

**If all you want is a working contact form, do not build this.** Paste a Formspree
URL into `ENDPOINT` in `src/pages/Contact.tsx:11`, add `https://formspree.io` to
`connect-src` in `vite.config.ts`, and you are done in five minutes with no servers,
no secrets, no abuse surface and no deliverability problems to own.

Build the backend if the **demonstration** is worth something to you. Your portfolio
claims API testing, contract validation, Playwright API automation and CI/CD. Right
now a visitor has to take that on trust. A small, real, properly specified API — with
its contract published, its tests running in CI and a monitor on it — turns the claim
into something they can click.

That is the only honest reason to add a backend to a static site. The rest of this
plan assumes you want it.

---

## 1. Shape

One serverless function behind the site's own origin.

```
portfolio.example/
  /                     static SPA            (unchanged)
  /api/contact          POST  — the form
  /api/health           GET   — liveness, for the monitor
```

**Netlify Functions**, because the site already deploys there: `public/_redirects` and
the generated `dist/_headers` are Netlify-specific, so the platform is already chosen.
No new vendor.

**Same-origin `/api/*` is not an accident.** The CSP already ships `connect-src 'self'`.
A same-origin function needs no CSP change; a third-party form service would need its
origin whitelisted. Keeping the API on the site's own origin also means no CORS
preflight and no cross-site cookie questions.

Needs a `netlify.toml` (there isn't one yet) to point at the functions directory and
pin the Node version to match `engines: >=20.19`.

---

## 2. Contract first

Nothing gets implemented before the contract exists and is agreed. An OpenAPI 3.1
document is the source of truth; the Postman collection and the mock are generated
from it, so they cannot drift.

### POST /api/contact

Request — `application/json`:

| field     | type   | rules                                   |
| --------- | ------ | --------------------------------------- |
| `name`    | string | 1–80 chars, trimmed, non-empty          |
| `email`   | string | RFC-ish, ≤254 chars                     |
| `message` | string | 10–2000 chars, trimmed                  |
| `website` | string | **must be empty** — honeypot            |

The first three mirror the validation the client already does
(`src/pages/Contact.tsx:15`). That is deliberate: the client's rules are a courtesy,
the server's are the contract. **Never trust the client's validation** — it is one
devtools edit away from anything.

Responses:

| status | body                                                        | when |
| ------ | ----------------------------------------------------------- | ---- |
| `202`  | `{ "status": "queued", "id": "<uuid>" }`                      | accepted for delivery |
| `400`  | `{ "error": "validation_failed", "fields": { "email": "…" } }` | bad input |
| `405`  | `{ "error": "method_not_allowed" }`                           | anything but POST |
| `413`  | `{ "error": "payload_too_large" }`                            | body over 8 KB |
| `429`  | `{ "error": "rate_limited", "retryAfter": 3600 }`             | over the limit |
| `502`  | `{ "error": "delivery_failed" }`                              | the mail provider failed |

**202, not 200.** The function hands the message to an email provider; it does not
know the mail arrived. 202 says "accepted, not yet delivered", which is the truth.
Returning 200 would repeat the mistake the UI already made when it claimed a `mailto:`
draft had been sent.

`fields` is keyed by field name so the client can mark the right input `aria-invalid`
without string-matching an error message.

### GET /api/health

`200 { "status": "ok", "commit": "<sha>", "time": "<iso>" }`. Exists so the monitor has
something cheap to hit and so a deploy can be verified from the outside.

---

## 3. Phases

**Phase 1 — contract and mock.** Write the OpenAPI spec. Generate the Postman
collection. Stand up a mock from the spec. The frontend can be pointed at the mock and
finished before a single line of the function exists — including the states the UI
cannot currently reach at all, because `ENDPOINT` is empty: `sending`, `sent`, and the
`error` branch. Those three are **untested code paths today**. The mock is how they
get tested.

**Phase 2 — implement.** The function: parse, enforce size, validate, honeypot, rate
limit, send, respond. No framework; it is one handler.

**Phase 3 — verify.** Three layers, because they catch different things:
- *Contract tests* — every response validated against the OpenAPI schema. Catches
  drift between the spec and the code.
- *Postman collection run* — the happy path and every error branch above, asserting
  status, body shape and headers.
- *Playwright API specs* — alongside the existing UI suite, so one command covers
  both, plus a UI test that drives the real form against the deployed endpoint.

Negative cases are the point here, not the happy path: empty body, wrong content-type,
honeypot filled, 2001-character message, 9 KB payload, 6th request in an hour, provider
returning 500.

**Phase 4 — CI.** This is also the fix for "no CI", which is already on the
production-readiness list. On PR: typecheck, build, Playwright, collection run,
contract check. On merge: deploy, then re-run the collection against the deployed URL
as a smoke test.

**Phase 5 — operate.** A monitor on `/api/health`, and an alert if `/api/contact` starts
returning 5xx. An enquiry silently failing is the worst outcome for a job-hunting site —
that is the whole reason the `mailto:` lie got fixed.

---

## 4. Abuse and secrets

A public POST endpoint that sends email is a spam relay if you build it carelessly.

- **Honeypot** — the `website` field, hidden from humans, must be empty.
- **Rate limit** — by IP, 5/hour. Netlify Blobs or Upstash for the counter.
- **Size cap** — reject over 8 KB before parsing.
- **Never echo input** into the response or into HTML. Everything the sender typed is
  untrusted.
- **Provider key** in Netlify env vars, never in the repo. Note the project is **not in
  git yet** — set that up before any secret exists, so there is no history to scrub.
- **SPF/DKIM** on the sending domain, or the mail lands in spam and you will not know.

Use a transactional provider (Resend, Postmark) rather than SMTP. They handle
deliverability, which is the part that quietly fails.

**Storage:** the simplest correct answer is to store nothing — send and forget. If you
want a record, Netlify Blobs with a retention period. Storing names, emails and
messages makes you a data controller; do it deliberately or not at all.

---

## 5. What this costs

Free at this volume on every service named. The real cost is **ownership**: a thing
that can break while you sleep, secrets to rotate, a dependency to patch, deliverability
to watch. That is the trade for having something testable to show.

---

## 6. Order of work

1. `netlify.toml`, Node pinned, functions directory
2. OpenAPI spec for both endpoints — reviewed before any code
3. Postman collection + mock from the spec
4. Point the frontend at the mock; finish and test `sending` / `sent` / `error`
5. Implement `/api/health`, deploy, prove the pipeline end to end on the trivial one
6. Implement `/api/contact`
7. Contract tests, collection run, Playwright API specs
8. CI on PR and on merge
9. Monitor and alerting
10. Publish the docs and link them from the site — the demonstration only counts if a
    visitor can find it

Step 5 before step 6 on purpose: prove deploy, routing, CSP, env vars and CI against an
endpoint that cannot fail for interesting reasons, so that when `/api/contact` breaks you
know it is the contact logic and not the plumbing.
