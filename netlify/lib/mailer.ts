import { profile } from '../../src/data/profile.ts';
import type { ContactMessage } from './validate.ts';
import { renderEnquiry } from './email-template.ts';

/** Anything that can deliver a message. Injected, so tests never send email. */
export type Mailer = (message: ContactMessage) => Promise<void>;

export class DeliveryError extends Error {}

/**
 * Resend's shared sender, usable without verifying a domain. It only delivers
 * to the address the Resend account was registered with; set CONTACT_FROM to an
 * address on a verified domain to lift that.
 */
const DEFAULT_FROM = 'Portfolio <onboarding@resend.dev>';

/**
 * Delivery through Resend.
 *
 * A transactional provider rather than SMTP, because deliverability is the part
 * that fails quietly: without SPF and DKIM on the sending domain the mail is
 * accepted, filed as spam, and nobody finds out until an enquiry is missed.
 *
 * The visitor's address goes in Reply-To, never in From. Sending as them would
 * fail the sending domain's own SPF and get the whole lot junked.
 *
 * Only RESEND_API_KEY is required. CONTACT_TO defaults to the address already
 * published on the contact page.
 */
export function resendMailer(env: Record<string, string | undefined>): Mailer {
  return async (message) => {
    const key = env.RESEND_API_KEY;
    const to = env.CONTACT_TO || profile.email;
    const from = env.CONTACT_FROM || DEFAULT_FROM;
    if (!key) throw new DeliveryError('RESEND_API_KEY is not set');

    const { subject, html, text } = renderEnquiry(message);

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: message.email,
        subject,
        html,
        text,
      }),
    });

    if (!res.ok) {
      // Body may carry the provider's reason; keep it for the log, never for
      // the response, which must not leak provider detail to the caller.
      throw new DeliveryError(`resend responded ${res.status}: ${await res.text().catch(() => '')}`);
    }
  };
}
