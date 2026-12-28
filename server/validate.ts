/**
 * Server-side validation for the contact payload.
 *
 * These rules mirror the client's in src/pages/Contact.tsx, and that duplication
 * is deliberate. The client's copy exists to give fast feedback; this one is the
 * contract. Anything arriving here is untrusted — the client is one devtools
 * edit, or one curl, away from sending whatever it likes.
 */
export type ContactMessage = { name: string; email: string; message: string };

export type ValidationResult =
  | { ok: true; value: ContactMessage }
  | { ok: false; fields: Record<string, string> };

export const LIMITS = {
  name: { min: 1, max: 80 },
  email: { max: 254 },
  message: { min: 10, max: 2000 },
  /** Bytes. Rejected before the body is parsed. */
  body: 8 * 1024,
} as const;

// Deliberately permissive. Email syntax is not worth policing beyond "has a
// local part, an @, and a dotted domain" — the only real proof is a reply.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const asString = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

export function validate(raw: unknown): ValidationResult {
  const fields: Record<string, string> = {};
  const body = (raw ?? {}) as Record<string, unknown>;

  const name = asString(body.name);
  const email = asString(body.email);
  const message = asString(body.message);

  if (!name) fields.name = 'Please enter your name.';
  else if (name.length > LIMITS.name.max) fields.name = `Please keep this under ${LIMITS.name.max} characters.`;

  if (!email) fields.email = 'Please enter your email address.';
  else if (email.length > LIMITS.email.max) fields.email = 'That email address is too long.';
  else if (!EMAIL.test(email)) fields.email = 'That does not look like an email address.';

  if (!message) fields.message = 'Please enter a message.';
  else if (message.length < LIMITS.message.min) fields.message = 'A little more detail would help.';
  else if (message.length > LIMITS.message.max) fields.message = `Please keep this under ${LIMITS.message.max} characters.`;

  if (Object.keys(fields).length) return { ok: false, fields };
  return { ok: true, value: { name, email, message } };
}

/**
 * The honeypot. A field hidden from people; anything that fills it is a bot.
 * Callers accept the request and drop it rather than returning an error —
 * telling a bot which check it failed just helps it past the check next time.
 */
export const looksAutomated = (raw: unknown): boolean =>
  asString((raw as Record<string, unknown> | null)?.website) !== '';
