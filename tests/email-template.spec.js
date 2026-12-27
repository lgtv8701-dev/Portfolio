import { test, expect } from '@playwright/test';
import { renderEnquiry } from '../netlify/lib/email-template.ts';

/**
 * The enquiry email is built from text a stranger typed into a public form.
 * These tests are mostly about one thing: none of it may arrive as markup.
 */
const base = { name: 'Jane Doe', email: 'jane@example.com', message: 'Hello there, this is fine.' };

test.describe('the enquiry email', () => {
  test('escapes markup in the message instead of rendering it', async () => {
    const { html } = renderEnquiry({ ...base, message: '<script>alert(1)</script>' });

    // The sender's tags must survive as text...
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    // ...and must not appear as an actual element. The template's own <script>
    // count is zero, so any occurrence here came from the sender.
    expect(html).not.toContain('<script>');
  });

  test('escapes markup in the name and the address', async () => {
    const { html } = renderEnquiry({
      ...base,
      name: '<img src=x onerror=alert(1)>',
      email: '"onmouseover="alert(1)@example.com',
    });
    // "onerror=" surviving as literal text is harmless; what matters is that it
    // is not inside a tag. So assert the escaped form is there and the tag is not.
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');

    // The address lands inside an href. The danger is a raw quote closing the
    // attribute early so the rest becomes attributes of the anchor — so look
    // for the raw sequence, not for the substring. Matching /<a [^>]*onmouseover/
    // flags the safely escaped version too, which is a false alarm.
    expect(html).not.toContain('"onmouseover="');
    expect(html).toContain('&quot;onmouseover=&quot;alert(1)@example.com');
  });

  test('keeps a link the sender typed as plain text', async () => {
    const { html } = renderEnquiry({
      ...base,
      message: 'Visit <a href="https://phish.example">your account</a> now.',
    });
    expect(html).not.toContain('href="https://phish.example"');
    expect(html).toContain('&lt;a href=&quot;https://phish.example&quot;&gt;');
  });

  test('strips newlines from the subject', async () => {
    const { subject } = renderEnquiry({ ...base, name: 'Jane\r\nBcc: someone@example.com' });
    expect(subject).not.toMatch(/[\r\n]/);
    expect(subject).toBe('Portfolio enquiry from Jane Bcc: someone@example.com');
  });

  test('always ships a plain-text alternative alongside the html', async () => {
    const { html, text } = renderEnquiry(base);
    expect(html).toContain('<!DOCTYPE html>');
    expect(text).toContain('Hello there, this is fine.');
    expect(text).not.toContain('<');
  });

  test('preserves the line breaks the sender typed', async () => {
    const { html } = renderEnquiry({ ...base, message: 'line one\n\nline two' });
    // pre-wrap keeps them without turning the message into markup
    expect(html).toContain('white-space:pre-wrap');
    expect(html).toContain('line one\n\nline two');
  });
});
