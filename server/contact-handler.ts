import { validate, looksAutomated, LIMITS } from './validate.ts';
import { createRateLimiter, clientKey, type Store } from './rate-limit.ts';
import { DeliveryError, type Mailer } from './mailer.ts';

export type Deps = { mailer: Mailer; store: Store; log?: (line: string) => void };

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });

/**
 * POST /api/contact
 *
 * Written against the Web platform's Request and Response, which is what
 * Netlify Functions v2 hands over — so this same function is what the local dev
 * server and the API tests exercise. No adapter in between means no gap between
 * what is tested and what ships.
 *
 * The order of the checks is the cheap ones first: refusing a wrong method or
 * an oversized body costs nothing, so neither should ever reach the parser, the
 * rate-limit store or the mail provider.
 */
export async function handleContact(req: Request, deps: Deps): Promise<Response> {
  const log = deps.log ?? (() => {});

  if (req.method !== 'POST') {
    return json(405, { error: 'method_not_allowed' }, { allow: 'POST' });
  }

  const declared = Number(req.headers.get('content-length') ?? '0');
  if (declared > LIMITS.body) return json(413, { error: 'payload_too_large' });

  const raw = await req.text();
  // content-length is a claim, not a fact. Measure what actually arrived.
  if (new TextEncoder().encode(raw).length > LIMITS.body) {
    return json(413, { error: 'payload_too_large' });
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return json(400, { error: 'validation_failed', fields: { body: 'Expected a JSON object.' } });
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return json(400, { error: 'validation_failed', fields: { body: 'Expected a JSON object.' } });
  }

  // Bots get a plausible 202 and nothing else. An error here would tell them
  // which field gave them away, and the next attempt would leave it blank.
  if (looksAutomated(parsed)) {
    log('contact: honeypot triggered, dropped');
    return json(202, { status: 'queued', id: crypto.randomUUID() });
  }

  const result = validate(parsed);
  if (!result.ok) return json(400, { error: 'validation_failed', fields: result.fields });

  const limiter = createRateLimiter(deps.store);
  const limit = await limiter(clientKey(req.headers));
  if (!limit.allowed) {
    return json(429, { error: 'rate_limited', retryAfter: limit.retryAfter },
      { 'retry-after': String(limit.retryAfter) });
  }

  try {
    await deps.mailer(result.value);
  } catch (err) {
    // The provider's reason belongs in the log, not the response: it can carry
    // account detail, and the caller can do nothing with it either way.
    log(`contact: delivery failed — ${err instanceof DeliveryError ? err.message : String(err)}`);
    return json(502, { error: 'delivery_failed' });
  }

  // 202, not 200. The message has been handed to a provider; whether it lands
  // in an inbox is not known yet, and saying "sent" would repeat the mistake
  // the UI used to make about mailto drafts.
  return json(202, { status: 'queued', id: crypto.randomUUID() });
}

/**
 * What Netlify Functions v2 passes as the second argument. Typed structurally
 * rather than imported, so the backend still needs no dependencies.
 */
export type FunctionContext = { deploy?: { id?: string }; site?: { name?: string } };

/**
 * GET /api/health — cheap enough to poll, useful enough to prove a deploy.
 *
 * It reports the deploy, because the question this gets asked is almost always
 * "is my change actually live?". COMMIT_REF is a BUILD variable and is not in
 * the function's runtime environment, which is why this used to answer
 * "unknown" on every deploy; context.deploy.id is available at runtime and
 * identifies the deploy exactly.
 */
export function handleHealth(
  req: Request,
  env: Record<string, string | undefined>,
  context: FunctionContext = {},
): Response {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return json(405, { error: 'method_not_allowed' }, { allow: 'GET' });
  }
  return json(200, {
    status: 'ok',
    commit: env.COMMIT_REF ?? 'unknown',
    deploy: context.deploy?.id ?? 'local',
    time: new Date().toISOString(),
  });
}
