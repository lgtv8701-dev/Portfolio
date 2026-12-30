import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { usePageTitle } from '../usePageTitle';
import { profile, awards, certifications, metrics } from '../data/profile';
import { approach } from '../data/approach';
import { SectionHead } from '../components/SectionHead';
import portrait264 from '../assets/nikhil-264.webp';
import portrait396 from '../assets/nikhil-396.webp';

export function About() {
  usePageTitle('About', `${profile.role} based in ${profile.location}.`);

  return (
    <>
      <section className="page-top">
        <SectionHead as="h1"
        kicker="About" title="Nikhil Mishra" />

        <div className="caps">
          {/* Centred in the card, which stretches to the height of the narrative
              beside it. alt is empty on purpose: the h1 directly above already
              says the name, so a description here would only repeat it. */}
          <div className="mat cap about-id">
            <span
              className="about-photo"
              /* The rim paints with the picture itself, so CSS needs the URL. The
                 small file on purpose: it is blurred 7px, so 264px is already
                 more detail than survives, and on a 2x screen it is the very
                 file the <img> loaded — no second download. */
              style={{ '--portrait': `url(${portrait264})` } as CSSProperties}
            >
              <img
                src={portrait264}
                srcSet={`${portrait264} 2x, ${portrait396} 3x`}
                width={132}
                height={132}
                alt=""
                decoding="async"
              />
            </span>
            <p>
              <strong>{profile.role}</strong>
              <span>{profile.location}</span>
            </p>
          </div>

          <div className="mat cap">
            <p>
              I started in core banking at Yes Bank, writing test cases for workflows where being
              wrong has regulatory consequences. That shaped how I work more than anything since.
            </p>
            <p style={{ marginTop: 14 }}>
              Four years later I'd built Playwright frameworks for Facebook and Instagram, run
              Selenium Grid across insurance claims workflows, and led a team of twelve. The
              through-line is the same: automation only counts once it runs in the pipeline and
              the team believes the result.
            </p>
            <p style={{ marginTop: 14 }}>
              Now I'm testing the systems that write tests — LLM and RAG applications judged on
              grounding and retrieval quality, not on whether the output reads well.
            </p>
          </div>
        </div>
      </section>

      <section>
        <SectionHead kicker="Numbers" title="What the work came to." />
        <div className="mat nums">
          {metrics.map(m => (
            <div className="ncell" key={m.label}>
              <div className="v">{m.value}</div>
              <div className="k">{m.label}</div>
              <div className="s">{m.source}</div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <SectionHead kicker="Recognition" title="Awards." />
        <div className="work two">
          {awards.map(a => (
            <div className="mat cap" key={a.title}>
              <h3>{a.title}</h3>
              <p style={{ marginTop: 8 }}>{a.detail}</p>
              <span className="chip">{a.when}</span>
            </div>
          ))}
        </div>
      </section>

      <section>
        <SectionHead kicker="Approach" title="How I work." />
        <div className="how">
          {approach.map(a => (
            <div className="mat hitem" key={a.n}>
              <div className="n mono">{a.n}</div>
              <h3>{a.title}</h3>
              <p>{a.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <SectionHead kicker="Certifications" title="Formally verified." />
        <div className="cs-meta" style={{ margin: 0 }}>
          {certifications.map(c => (
            <span className="chip" key={c.name}>{c.name} · {c.issuer}</span>
          ))}
        </div>
      </section>

      <section>
        <div className="mat contact">
          <div>
            <h2>Open to SDET and AI QA roles.</h2>
            <p>Happy to talk about test strategy, framework design, or a suite that's slower than it should be.</p>
          </div>
          <Link className="btn btn-p" to="/contact">Get in touch</Link>
        </div>
      </section>
    </>
  );
}
