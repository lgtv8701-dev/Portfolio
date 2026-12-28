import type { ContactMessage } from './validate.ts';

/**
 * The enquiry email.
 *
 * Kept apart from the transport so it can be rendered and looked at without
 * sending anything — see scripts/preview-email.mjs.
 *
 * Everything the sender typed is escaped before it reaches the HTML. This is
 * the one thing in here that is not cosmetic: an unescaped message could put
 * its own markup and links into an email that arrives looking like it came
 * from your own site, which is a convincing place to phish from.
 */
const ESCAPES: Record<string, string> = {
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
};
const esc = (s: string) => s.replace(/[&<>"']/g, c => ESCAPES[c]);

/** Inline styles only: many clients drop a <style> block, Gmail among them. */
const S = {
  page: 'margin:0;padding:24px;background:#F4F5F9;'
    + "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;",
  card: 'max-width:560px;margin:0 auto;background:#ffffff;border-radius:14px;'
    + 'overflow:hidden;border:1px solid #E3E7F1;',
  bar: 'height:4px;background:linear-gradient(90deg,#8A62FF,#5B3DE8 52%,#6A2FC9);',
  body: 'padding:28px 30px;',
  kicker: 'margin:0 0 6px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;'
    + 'color:#5B3DE8;font-weight:600;',
  name: 'margin:0 0 20px;font-size:21px;line-height:1.25;color:#0B0D14;font-weight:700;',
  quote: 'margin:0 0 24px;padding:16px 18px;background:#F7F8FC;border-left:3px solid #5B3DE8;'
    + 'border-radius:0 8px 8px 0;font-size:15px;line-height:1.6;color:#1C2030;'
    + 'white-space:pre-wrap;word-break:break-word;',
  rule: 'border:0;border-top:1px solid #E9ECF4;margin:0 0 18px;',
  meta: 'margin:0 0 6px;font-size:13px;line-height:1.5;color:#434A5D;',
  label: 'display:inline-block;min-width:64px;color:#8A90A2;',
  link: 'color:#4F46E5;text-decoration:none;font-weight:600;',
  foot: 'margin:18px 0 0;font-size:12px;line-height:1.5;color:#8A90A2;',
};

export type Rendered = { subject: string; html: string; text: string };

export function renderEnquiry(m: ContactMessage, sentAt: Date = new Date()): Rendered {
  // A subject is not HTML, but it is a header: newlines have no business in one.
  const name = m.name.replace(/[\r\n]+/g, ' ').trim();
  const when = sentAt.toLocaleString('en-GB', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata',
  });

  const html = `<!DOCTYPE html>
<html lang="en">
  <head><meta charset="utf-8" /><meta name="color-scheme" content="light" /></head>
  <body style="${S.page}">
    <!-- shown in the inbox list, before the message is opened -->
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(m.message.slice(0, 120))}</div>
    <div style="${S.card}">
      <div style="${S.bar}"></div>
      <div style="${S.body}">
        <p style="${S.kicker}">New enquiry</p>
        <h1 style="${S.name}">${esc(name)}</h1>

        <div style="${S.quote}">${esc(m.message)}</div>

        <hr style="${S.rule}" />
        <p style="${S.meta}"><span style="${S.label}">Email</span>
          <a href="mailto:${esc(m.email)}" style="${S.link}">${esc(m.email)}</a></p>
        <p style="${S.meta}"><span style="${S.label}">Sent</span>${esc(when)} IST</p>
        <p style="${S.foot}">Reply to this email and it goes straight back to them.</p>
      </div>
    </div>
  </body>
</html>`;

  // Not a courtesy: some clients and most screen readers prefer it, and a
  // message with no text alternative scores worse with spam filters.
  const text = [
    `New enquiry from ${name}`,
    '',
    m.message,
    '',
    '---',
    `Email: ${m.email}`,
    `Sent:  ${when} IST`,
    '',
    'Reply to this email and it goes straight back to them.',
  ].join('\n');

  return { subject: `Portfolio enquiry from ${name}`, html, text };
}
