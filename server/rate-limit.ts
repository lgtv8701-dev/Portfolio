/**
 * A fixed-window rate limiter over a pluggable store.
 *
 * Be clear about what the bundled store is and is not. `memoryStore` counts
 * within one warm function instance. Serverless spreads traffic across
 * instances and discards them, so a determined sender gets a fresh allowance
 * every cold start: it raises the cost of spamming, it does not cap it.
 *
 * For a real cap, back it with something shared — Netlify Blobs or Upstash —
 * by passing a store with the same two methods. That is the only change needed;
 * nothing else here knows where the counter lives.
 */
export type Store = {
  get(key: string): Promise<number | undefined>;
  set(key: string, hits: number, expiresAt: number): Promise<void>;
};

export type RateLimit = { allowed: boolean; retryAfter: number };

export const WINDOW_SECONDS = 3600;
export const MAX_IN_WINDOW = 5;

export function memoryStore(): Store {
  const hits = new Map<string, { n: number; expiresAt: number }>();
  return {
    async get(key) {
      const row = hits.get(key);
      if (!row) return undefined;
      if (row.expiresAt <= Date.now()) { hits.delete(key); return undefined; }
      return row.n;
    },
    async set(key, n, expiresAt) { hits.set(key, { n, expiresAt }); },
  };
}

export function createRateLimiter(store: Store, max = MAX_IN_WINDOW, windowSeconds = WINDOW_SECONDS) {
  return async function check(key: string): Promise<RateLimit> {
    const used = (await store.get(key)) ?? 0;
    if (used >= max) return { allowed: false, retryAfter: windowSeconds };
    await store.set(key, used + 1, Date.now() + windowSeconds * 1000);
    return { allowed: true, retryAfter: 0 };
  };
}

/**
 * The sender's address. Netlify sets x-nf-client-connection-ip; x-forwarded-for
 * is the fallback and its first entry is the client, the rest are proxies.
 * Returns a stable string even when both are absent, so a missing header can
 * never be read as "unlimited".
 */
export function clientKey(headers: Headers): string {
  const direct = headers.get('x-nf-client-connection-ip');
  if (direct) return direct;
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return 'unknown';
}
