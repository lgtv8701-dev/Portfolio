import { useState, type FormEvent } from 'react';
import { usePageTitle } from '../usePageTitle';
import { profile } from '../data/profile';
import { SectionHead } from '../components/SectionHead';

/**
 * Paste a Formspree (or similar) endpoint here and the form posts to it.
 * Left empty, the form validates and then hands off to the mail client,
 * so it works correctly before any backend exists.
 */
/**
 * The API lives on the site's own origin, which is why the CSP's
 * `connect-src 'self'` needs no exception. Set VITE_CONTACT_ENDPOINT to '' to
 * fall back to handing the visitor a mailto draft instead.
 */
const ENDPOINT = import.meta.env.VITE_CONTACT_ENDPOINT ?? '/api/contact';

type Errors = { name?: string; email?: string; message?: string };

function validate(name: string, email: string, message: string): Errors {
  const e: Errors = {};
  if (!name.trim()) e.name = 'Please enter your name.';
  if (!email.trim()) e.email = 'Please enter your email address.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) e.email = 'That does not look like an email address.';
  if (!message.trim()) e.message = 'Please enter a message.';
  else if (message.trim().length < 10) e.message = 'A little more detail would help.';
  return e;
}

export function Contact() {
  usePageTitle('Contact', `Get in touch with ${profile.name}, ${profile.role}.`);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  // 'drafted' is the mailto path: a draft was handed to the visitor's mail app
  // and still has to be sent from there. Reporting that as 'sent' was a lie —
  // and on a machine with no mail client configured, nothing happens at all
  // and the enquiry is lost silently.
  const [state, setState] = useState<
    'idle' | 'sending' | 'sent' | 'drafted' | 'rate-limited' | 'error'
  >('idle');
  // The honeypot's value. Hidden from people, so anything in it came from a bot.
  const [website, setWebsite] = useState('');
  // Assembled on demand, so the number is not sitting in the markup for scrapers.
  const [phone, setPhone] = useState<string | null>(null);

  /** Back to a blank form, so a second message does not need a page reload. */
  function reset() {
    setName(''); setEmail(''); setMessage(''); setWebsite('');
    setErrors({});
    setState('idle');
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const found = validate(name, email, message);
    setErrors(found);
    if (Object.keys(found).length) return;

    if (!ENDPOINT) {
      const body = encodeURIComponent(`${message}\n\n— ${name} (${email})`);
      window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent('Portfolio enquiry')}&body=${body}`;
      setState('drafted');
      return;
    }

    setState('sending');
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        // website is the honeypot. Always sent, always empty for a person.
        body: JSON.stringify({ name, email, message, website }),
      });

      // The API keys its errors by field name precisely so they can be put back
      // on the right input rather than flattened into one banner.
      if (res.status === 400) {
        const body = await res.json().catch(() => null);
        setErrors(body?.fields ?? { message: 'That did not go through.' });
        setState('idle');
        return;
      }
      if (res.status === 429) { setState('rate-limited'); return; }
      if (!res.ok) throw new Error(String(res.status));

      setState('sent');
      setName(''); setEmail(''); setMessage('');
    } catch {
      setState('error');
    }
  }

  return (
    <section className="page-top">
      <SectionHead
        as="h1"
        kicker="Contact"
        title="Let's talk about your test strategy."
        blurb="Open to SDET and AI QA roles, and to conversations about suites that are slower than they should be."
      />

      <div className="caps">
        <form className="mat form" onSubmit={onSubmit} noValidate data-testid="contact-form">
          <div className="field">
            <label htmlFor="name">Name</label>
            <input
              id="name" name="name" value={name} autoComplete="name"
              onChange={e => setName(e.target.value)}
              aria-invalid={errors.name ? 'true' : undefined}
              aria-describedby={errors.name ? 'name-err' : undefined}
            />
            {errors.name && <span className="err" id="name-err" role="alert">{errors.name}</span>}
          </div>

          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email" name="email" type="email" value={email} autoComplete="email"
              onChange={e => setEmail(e.target.value)}
              aria-invalid={errors.email ? 'true' : undefined}
              aria-describedby={errors.email ? 'email-err' : undefined}
            />
            {errors.email && <span className="err" id="email-err" role="alert">{errors.email}</span>}
          </div>

          <div className="field">
            <label htmlFor="message">Message</label>
            <textarea
              id="message" name="message" value={message}
              onChange={e => setMessage(e.target.value)}
              aria-invalid={errors.message ? 'true' : undefined}
              aria-describedby={errors.message ? 'message-err' : undefined}
            />
            {errors.message && <span className="err" id="message-err" role="alert">{errors.message}</span>}
          </div>

          {state === 'sent' ? (
            <>
              <div className="sent" role="status">Thanks — your message is on its way.</div>
              {/* The thanks used to replace the button outright, which left no way
                  back to a blank form short of reloading the page. */}
              <button className="btn btn-s" type="button" onClick={reset}
                      style={{ justifySelf: 'start' }}>
                Send another message
              </button>
            </>
          ) : (
            <>
              {state === 'drafted' && (
                <div className="sent" role="status">
                  Your email app should have opened with this message ready — it still
                  has to be sent from there. If nothing opened, write to{' '}
                  <a href={`mailto:${profile.email}`}>{profile.email}</a> instead.
                </div>
              )}
              <div className="form-actions">
                <button className="btn btn-p" type="submit" disabled={state === 'sending'}>
                  {state === 'sending' ? 'Sending…'
                    : state === 'drafted' ? 'Open email app again'
                    : 'Send message'}
                </button>
                {/* The drafted values are kept deliberately — the mail app may never
                    have opened — so clearing them has to be the visitor's choice. */}
                {state === 'drafted' && (
                  <button className="btn btn-s" type="button" onClick={reset}>
                    Start over
                  </button>
                )}
              </div>
            </>
          )}
          {state === 'error' && (
            <div className="err" role="alert">That didn't go through. Email me directly instead.</div>
          )}
          {state === 'rate-limited' && (
            <div className="err" role="alert">
              That's a few messages in a short time. Try again later, or email me directly.
            </div>
          )}

          {/* The honeypot. Off-screen rather than display:none, because some
              bots skip what is display:none; hidden from assistive tech and
              from the tab order, so nobody but a script will ever fill it. */}
          <div className="hp" aria-hidden="true">
            <label htmlFor="website">Leave this empty</label>
            <input
              id="website" name="website" type="text" tabIndex={-1}
              autoComplete="off" value={website}
              onChange={e => setWebsite(e.target.value)}
            />
          </div>
          <p className="form-note">Usually replies within 24 hours.</p>
        </form>

        <div className="mat cap">
          <h2>Direct</h2>
          <p>Whichever is easiest.</p>
          <div className="cdet" style={{ marginTop: 4 }}>
            <a href={`mailto:${profile.email}`}>{profile.email}</a>
            {phone ? (
              <a href={`tel:${phone.replace(/\s/g, '')}`}>{phone}</a>
            ) : (
              <button type="button" onClick={() => setPhone(profile.phoneParts.join(' '))}>
                Show phone number
              </button>
            )}
            <a href={profile.linkedin} target="_blank" rel="noreferrer noopener">LinkedIn</a>
            <a href={profile.resumeUrl} download>Résumé</a>
          </div>

          <h2 style={{ marginTop: 26 }}>Location</h2>
          <p>{profile.location} — open to remote and hybrid.</p>
        </div>
      </div>
    </section>
  );
}
