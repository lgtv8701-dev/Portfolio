import { test, expect } from '@playwright/test';
import { validate, responseSchema } from './helpers/schema.mjs';
import spec from '../public/openapi.json' with { type: 'json' };

/**
 * Contract tests for the two API endpoints.
 *
 * Every assertion about a response body goes through the schemas in
 * public/openapi.json rather than through shapes copied into this file. If the
 * implementation and the published contract ever disagree, these fail — which
 * is the only thing that stops a spec becoming decoration.
 *
 * They run in the `api` project only: the contract does not vary by browser.
 */

/** Assert a response matches what the spec promises for that path and status. */
async function conforms(res, pathName, method, status) {
  expect(res.status(), `${method.toUpperCase()} ${pathName}`).toBe(status);
  expect(res.headers()['content-type']).toContain('application/json');
  const body = await res.json();
  const problems = validate(body, responseSchema(spec, pathName, method, status), spec);
  expect(problems, `response does not match the contract:\n${problems.join('\n')}`).toEqual([]);
  return body;
}

/** A distinct caller per test: the rate limiter keys on address. */
const asClient = id => ({ 'x-forwarded-for': `203.0.113.${id}`, 'content-type': 'application/json' });

const validMessage = (email = 'real@example.com') => ({
  name: 'Real Person',
  email,
  message: 'I would like to talk about an SDET role on your team.',
});

test.describe('GET /api/health', () => {
  test('reports the documented shape', async ({ request }) => {
    const body = await conforms(await request.get('/api/health'), '/health', 'get', 200);
    expect(body.status).toBe('ok');
    expect(Date.parse(body.time)).not.toBeNaN();
  });

  test('refuses anything but GET', async ({ request }) => {
    await conforms(await request.post('/api/health'), '/health', 'get', 405);
  });
});

test.describe('POST /api/contact', () => {
  test('accepts a valid message and reports it as queued, not sent', async ({ request }) => {
    const email = 'queued@example.com';
    const res = await request.post('/api/contact', {
      headers: asClient(10), data: validMessage(email),
    });
    const body = await conforms(res, '/contact', 'post', 202);
    // 202 and "queued", because the provider has it and the inbox may not.
    expect(body.status).toBe('queued');

    const { delivered } = await (await request.get('/api/_delivered')).json();
    const mine = delivered.filter(m => m.email === email);
    expect(mine, 'the message should have reached the mailer').toHaveLength(1);
    expect(mine[0].message).toContain('SDET role');
  });

  test('refuses anything but POST, and says so in Allow', async ({ request }) => {
    const res = await request.get('/api/contact');
    await conforms(res, '/contact', 'post', 405);
    expect(res.headers()['allow']).toBe('POST');
  });

  test('rejects a body that is not a JSON object', async ({ request }) => {
    for (const data of ['not json at all', '[]', '"a string"', 'null']) {
      const res = await request.post('/api/contact', { headers: asClient(11), data });
      const body = await conforms(res, '/contact', 'post', 400);
      expect(body.fields.body, `for ${data}`).toBeTruthy();
    }
  });

  test('names every invalid field, keyed by field', async ({ request }) => {
    const body = await conforms(
      await request.post('/api/contact', { headers: asClient(12), data: {} }),
      '/contact', 'post', 400,
    );
    expect(Object.keys(body.fields).sort()).toEqual(['email', 'message', 'name']);
  });

  test('rejects a malformed email and a too-short message, and nothing else', async ({ request }) => {
    const body = await conforms(
      await request.post('/api/contact', {
        headers: asClient(13), data: { name: 'A', email: 'nope', message: 'hi' },
      }),
      '/contact', 'post', 400,
    );
    expect(Object.keys(body.fields).sort()).toEqual(['email', 'message']);
  });

  test('enforces the documented maximum message length', async ({ request }) => {
    const max = spec.components.schemas.ContactRequest.properties.message.maxLength;
    const ok = await request.post('/api/contact', {
      headers: asClient(14), data: { ...validMessage('atmax@example.com'), message: 'x'.repeat(max) },
    });
    await conforms(ok, '/contact', 'post', 202);

    const over = await request.post('/api/contact', {
      headers: asClient(15), data: { ...validMessage(), message: 'x'.repeat(max + 1) },
    });
    const body = await conforms(over, '/contact', 'post', 400);
    expect(body.fields.message).toBeTruthy();
  });

  test('rejects an oversized body before parsing it', async ({ request }) => {
    const res = await request.post('/api/contact', {
      headers: asClient(16), data: { ...validMessage(), message: 'y'.repeat(9000) },
    });
    await conforms(res, '/contact', 'post', 413);
  });

  test('accepts a honeypot submission but does not deliver it', async ({ request }) => {
    const email = 'bot@example.com';
    const res = await request.post('/api/contact', {
      headers: asClient(17),
      data: { ...validMessage(email), website: 'http://spam.example' },
    });
    // 202 on purpose: an error would tell the bot which check caught it.
    await conforms(res, '/contact', 'post', 202);

    const { delivered } = await (await request.get('/api/_delivered')).json();
    expect(delivered.filter(m => m.email === email),
      'a honeypot submission must never reach the mailer').toHaveLength(0);
  });

  test('never echoes the sender input back in the response', async ({ request }) => {
    const payload = '<script>alert(1)</script>';
    const res = await request.post('/api/contact', {
      headers: asClient(18), data: { name: payload, email: payload, message: payload },
    });
    expect(await res.text()).not.toContain('<script>');
  });

  test('is not cacheable', async ({ request }) => {
    const res = await request.post('/api/contact', {
      headers: asClient(19), data: validMessage('cache@example.com'),
    });
    expect(res.headers()['cache-control']).toContain('no-store');
  });

  test('rate limits one caller after the documented allowance', async ({ request }) => {
    const headers = asClient(99);
    for (let i = 1; i <= 5; i++) {
      const res = await request.post('/api/contact', {
        headers, data: validMessage(`limit${i}@example.com`),
      });
      expect(res.status(), `request ${i} should still be allowed`).toBe(202);
    }

    const blocked = await request.post('/api/contact', {
      headers, data: validMessage('limit6@example.com'),
    });
    const body = await conforms(blocked, '/contact', 'post', 429);
    expect(body.retryAfter).toBeGreaterThan(0);
    expect(Number(blocked.headers()['retry-after'])).toBe(body.retryAfter);

    // and a different caller is unaffected
    const other = await request.post('/api/contact', {
      headers: asClient(98), data: validMessage('other@example.com'),
    });
    expect(other.status()).toBe(202);
  });
});
