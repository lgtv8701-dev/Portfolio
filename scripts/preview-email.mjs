/**
 * Renders the enquiry email to a file so it can be looked at without sending.
 *
 *   npm run email
 *
 * The sample deliberately contains characters that must be escaped. If the
 * preview ever shows a rendered link or bold text where the sender typed
 * markup, the escaping has regressed.
 */
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderEnquiry } from '../netlify/lib/email-template.ts';

const sample = {
  name: 'Priya Raman',
  email: 'priya.raman@example.com',
  message: `Hi Nikhil,

We're hiring an SDET for our payments team and your MidChains case study is
close to what we're dealing with — multi-currency flows, Appium coverage ported
from Playwright.

Would you be open to a call next week? <b>Not bold</b> & "quoted" <script>alert(1)</script>

Priya`,
};

const { subject, html, text } = renderEnquiry(sample, new Date('2026-12-27T11:20:00Z'));

// Written into the project, next to everything else, and git-ignored. Open it
// in a browser to see what lands in the inbox.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'email-preview.html');
writeFileSync(out, html);

console.log(`subject: ${subject}`);
console.log(`html:    ${html.length} bytes`);
console.log(`open:    file://${out}`);
console.log('--- plain text alternative ---');
console.log(text);
