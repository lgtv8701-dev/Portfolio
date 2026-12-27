/**
 * Runs the API locally, for development and for the Playwright API specs.
 *
 * It mounts the same handlers the deployed functions export. They are written
 * against Request/Response, which Netlify Functions v2 passes natively, so this
 * server does no adaptation beyond moving bytes on and off node:http — there is
 * no second implementation to drift from the real one.
 *
 *   node scripts/api-dev.mjs [port]
 *
 * The mailer is swapped for one that records instead of sending, unless
 * RESEND_API_KEY is set. Tests must never put mail on the wire.
 */
import { createServer } from 'node:http';
import { handleContact, handleHealth } from '../netlify/lib/contact-handler.ts';
import { resendMailer } from '../netlify/lib/mailer.ts';
import { memoryStore } from '../netlify/lib/rate-limit.ts';

const port = Number(process.argv[2] ?? 8888);
const store = memoryStore();
export const delivered = [];

const mailer = process.env.RESEND_API_KEY
  ? resendMailer(process.env)
  : async message => {
      if (process.env.FAIL_DELIVERY === '1') throw new Error('forced delivery failure');
      delivered.push(message);
    };

const toRequest = (req, body) =>
  new Request(`http://localhost:${port}${req.url}`, {
    method: req.method,
    headers: req.headers,
    body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
  });

const server = createServer(async (req, res) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const request = toRequest(req, Buffer.concat(chunks));

  let response;
  const path = new URL(request.url).pathname;
  if (path === '/api/contact') {
    response = await handleContact(request, { store, mailer, log: () => {} });
  } else if (path === '/api/health') {
    response = handleHealth(request, process.env);
  } else if (path === '/api/_delivered') {
    // Test-only, and it exists only in this file — never in the deployed
    // function. Without it a test can see that the honeypot returns 202 but
    // not that the message was actually dropped, which is the whole point.
    response = new Response(JSON.stringify({ count: delivered.length, delivered }), {
      status: 200, headers: { 'content-type': 'application/json' },
    });
  } else if (path === '/api/_reset' && request.method === 'POST') {
    delivered.length = 0;
    response = new Response(null, { status: 204 });
  } else {
    response = new Response(JSON.stringify({ error: 'not_found' }), {
      status: 404, headers: { 'content-type': 'application/json' },
    });
  }

  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
});

server.listen(port, () => console.log(`api-dev listening on http://localhost:${port}`));
