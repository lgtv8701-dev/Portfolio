import { handleContact } from '../server/contact-handler.ts';
import { resendMailer } from '../server/mailer.ts';
import { memoryStore } from '../server/rate-limit.ts';
import { toWebRequest, sendWebResponse, type NodeRequest, type NodeResponse } from '../server/http.ts';

/**
 * Vercel entry for POST /api/contact.
 *
 * Vercel maps a file in api/ to a route of the same name, so this needs no
 * rewrite of its own — but vercel.json must still list /api before the SPA
 * catch-all, or a missing function would return index.html with a 200 and the
 * form would report an enquiry as sent that nobody received.
 *
 * The store is in-memory and so only limits within a warm instance; see
 * server/rate-limit.ts.
 */
const store = memoryStore();

export default async function handler(req: NodeRequest, res: NodeResponse): Promise<void> {
  const response = await handleContact(await toWebRequest(req), {
    mailer: resendMailer(process.env),
    store,
    log: line => console.log(line),
  });
  await sendWebResponse(res, response);
}
