import type { ContactMessage } from './validate.ts';

/** Anything that can deliver a message. Injected, so tests never send email. */
export type Mailer = (message: ContactMessage) => Promise<void>;

export class DeliveryError extends Error {}

/**
 * Delivery through Resend.
 *
 * A transactional provider rather than SMTP, because deliverability is the part
 * that fails quietly: without SPF and DKIM on the sending domain the mail is
 * accepted, filed as spam, and nobody finds out until an enquiry is missed.
 *
 * The visitor's address goes in Reply-To, never in From. Sending as them would
 * fail the sending domain's own SPF and get the whole lot junked.
 */
export function resendMailer(env: Record<string, string | undefined>): Mailer {
  return async (message) => {
    const key = env.RESEND_API_KEY;
    const to = env.CONTACT_TO;
    const from = env.CONTACT_FROM;
    if (!key || !to || !from) {
      throw new DeliveryError('RESEND_API_KEY, CONTACT_TO and CONTACT_FROM must all be set');
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: message.email,
        subject: `Portfolio enquiry from ${message.name}`,
        text: `${message.message}\n\n— ${message.name} <${message.email}>`,
      }),
    });

    if (!res.ok) {
      // Body may carry the provider's reason; keep it for the log, never for
      // the response, which must not leak provider detail to the caller.
      throw new DeliveryError(`resend responded ${res.status}: ${await res.text().catch(() => '')}`);
    }
  };
}
