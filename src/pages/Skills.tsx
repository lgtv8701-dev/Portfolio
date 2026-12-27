import { usePageTitle } from '../usePageTitle';
import { stackGroups, capabilities, packSkillCards } from '../data/skills';
import { certifications } from '../data/profile';
import { IconTile } from '../components/Icon';
import { SectionHead } from '../components/SectionHead';

export function Skills() {
  usePageTitle('Skills', 'Playwright, Appium, Selenium, LLM and RAG testing, API automation, CI/CD and reporting.');

  return (
    <>
      <section className="page-top">
        <SectionHead
          as="h1"
        kicker="The stack"
          title="Tools I actually ship with."
          blurb="Grouped by what they are for, not by how impressive the list looks."
        />
        <div className="sgrid">
          {stackGroups.map(g => (
            <div className="mat sgroup" key={g.title}>
              <h2>{g.title}</h2>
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

      <section>
        <SectionHead kicker="In full" title="Everything, written out." />
        <div className="sgrid full">
          {packSkillCards().map(card => (
            <div className="mat sgroup" key={card.map(c => c.title).join(' + ')}>
              {card.map(c => (
                <div className="sgroup-part" key={c.title}>
                  <h3>{c.title}</h3>
                  <div className="cs-meta" style={{ margin: 0 }}>
                    {c.skills.map(s => <span className="chip" key={s}>{s}</span>)}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section>
        <SectionHead kicker="Certifications" title="Formally verified." />
        <div className="work two">
          {certifications.map(c => (
            <div className="mat cap" key={c.name}>
              <h3 style={{ fontSize: 16 }}>{c.name}</h3>
              <p style={{ margin: 0, marginTop: 6 }}>{c.issuer}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
