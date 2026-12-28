import { handleContact } from '../../server/contact-handler.ts';
import { resendMailer } from '../../server/mailer.ts';
import { memoryStore } from '../../server/rate-limit.ts';

/**
 * Netlify Functions v2 entry. Thin on purpose — everything worth testing lives
 * in handleContact, which takes its mailer and its store as arguments.
 *
 * The store is in-memory, which only limits within a warm instance. See
 * rate-limit.ts: swapping in Netlify Blobs is a one-line change here.
 */
const store = memoryStore();

export default async (req: Request): Promise<Response> =>
  handleContact(req, {
    mailer: resendMailer(process.env),
    store,
    log: line => console.log(line),
  });

export const config = { path: '/api/contact' };
