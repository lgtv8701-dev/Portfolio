import { Link } from 'react-router';
import { usePageTitle } from '../usePageTitle';
import { profile, metrics, coreStack, dayToDay } from '../data/profile';
import { projects } from '../data/projects';
import { stackGroups, capabilities } from '../data/skills';
import { approach } from '../data/approach';
import { IconTile } from '../components/Icon';
import { AutomationFlow } from '../components/AutomationFlow';
import { Marquee } from '../components/Marquee';
import { WorkCard } from '../components/WorkCard';
import { SectionHead } from '../components/SectionHead';
import { ArrowRight } from '../components/Arrow';

export function Home() {
  usePageTitle('', profile.lede);
  const featured = projects.slice(0, 3);

  return (
    <>
      {/* ── HERO ───────────────────────────────── */}
      <section className="hero">
        <div className="hero-copy">
          <span className="status">
            <span className="dot" aria-hidden="true" />
            {profile.availability} · {profile.location}
          </span>
          <h1>
            {profile.headline.before}
            <em>{profile.headline.accent}</em>
          </h1>
          <p className="lede">
            Four and a half years as an SDET across <b>Meta's</b> consumer platforms and{' '}
            <b>MidChains'</b> digital-asset banking stack. Playwright and Appium frameworks,
            API coverage, CI/CD — and now testing the LLM systems moving into the test loop.
          </p>
          <div className="cta">
            <Link className="btn btn-p" to="/work">Selected work</Link>
            <a className="btn btn-s" href={profile.linkedin} target="_blank" rel="noreferrer noopener">
              LinkedIn
            </a>
          </div>
          <div className="heroicons">
            <span className="lbl">Core stack</span>
            {coreStack.map(id => <IconTile key={id} id={id} small />)}
          </div>
        </div>
        <AutomationFlow />
      </section>

      <Marquee icons={dayToDay} label="Day to day" />

      {/* ── WORK, before the claims ────────────── */}
      <section id="work">
        <SectionHead
          kicker="Selected work"
          title="Five engagements, five domains."
          blurb="Fintech, social at scale, health insurance and core banking — web and mobile."
          aside={<Link className="tlink" to="/work">All work <ArrowRight /></Link>}
        />
        <div className="work">
          {featured.map(p => <WorkCard key={p.slug} project={p} />)}
        </div>
      </section>

      {/* ── OUTCOMES ───────────────────────────── */}
      <section>
        <SectionHead kicker="Outcomes" title="What the automation changed." />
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

      {/* ── STACK ──────────────────────────────── */}
      <section id="stack">
        <SectionHead
          kicker="The stack"
          title="Tools I actually ship with."
          aside={<Link className="tlink" to="/skills">Full skill set <ArrowRight /></Link>}
        />
        <div className="sgrid">
          {stackGroups.map(g => (
            <div className="mat sgroup" key={g.title}>
              <h3>{g.title}</h3>
              <div className="items">
                {g.items.map(i => (
                  <span className="item" key={i.label}>
                    <IconTile id={i.icon} label={i.label} />
                    <span>{i.label}</span>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── CAPABILITIES ───────────────────────── */}
      <section>
        <SectionHead kicker="Capabilities" title="Four areas I own end to end." />
        <div className="caps cards">
          {capabilities.map(c => (
            <div className="mat cap" key={c.title}>
              <div className="ch">
                <IconTile id={c.icon} label={c.title} />
                <h3>{c.title}</h3>
              </div>
              <p>{c.blurb}</p>
              <ul>{c.points.map(p => <li key={p}>{p}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      {/* ── APPROACH ───────────────────────────── */}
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

      {/* ── CONTACT ────────────────────────────── */}
      <section>
        <div className="mat contact">
          <div>
            <h2>Let's talk about your test strategy.</h2>
            <p>
              Open to SDET and AI QA roles, and to conversations about suites that are slower
              than they should be.
            </p>
          </div>
          <Link className="btn btn-p" to="/contact">Get in touch</Link>
        </div>
      </section>
    </>
  );
}
