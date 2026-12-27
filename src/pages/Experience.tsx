import { Link } from 'react-router';
import { usePageTitle } from '../usePageTitle';
import { roles } from '../data/experience';
import { projects, projectBySlug } from '../data/projects';
import { profile } from '../data/profile';
import { IconTile } from '../components/Icon';
import { SectionHead } from '../components/SectionHead';

export function Experience() {
  usePageTitle('Experience', 'Four and a half years across iBOSS Tech Solutions and Hexaware Technologies.');

  return (
    <>
      <section className="page-top">
        <SectionHead
          as="h1"
        kicker="Experience"
          title="Where I've worked."
          blurb={`${profile.yearsExperience} years, two companies, five clients.`}
        />

        <div className="tl">
          {roles.map(r => (
            <div className="mat tlrow" key={r.company}>
              <span className="when mono">{r.period}</span>
              <span>
                <h2>{r.company}</h2>
                <span className="role">{r.title} · {r.clients}</span>
              </span>
              <span className="cls">
                {r.icons.map(id => <IconTile key={id} id={id} small />)}
              </span>
            </div>
          ))}

          <div className="mat tlrow">
            <span className="when mono">{profile.education.period}</span>
            <span>
              <h2>{profile.education.institution}</h2>
              <span className="role">{profile.education.degree}</span>
            </span>
            <span className="cls" />
          </div>
        </div>
      </section>

      {roles.map(role => (
        <section key={role.company}>
          <SectionHead kicker={role.period} title={role.company} blurb={role.title} />
          <div className="work two">
            {role.projects.map(slug => {
              const p = projectBySlug(slug);
              if (!p) return null;
              return (
                <Link className="mat mat-lift cs-block" to={`/work/${p.slug}`} key={slug}>
                  <div className="dom" style={{ marginBottom: 10 }}>{p.domain}</div>
                  <h3>{p.client}</h3>
                  <p style={{ marginTop: 8 }}>{p.summary}</p>
                  <div className="cs-meta">
                    <span className="chip">{p.role}</span>
                    <span className="chip">{p.period}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ))}

      <section>
        <div className="mat contact">
          <div>
            <h2>The full history is on the résumé.</h2>
            <p>Dates, tech stacks and responsibilities for all {projects.length} engagements.</p>
          </div>
          <a className="btn btn-p" href={profile.resumeUrl} download>Download résumé</a>
        </div>
      </section>
    </>
  );
}
