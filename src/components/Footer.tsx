import { Link } from 'react-router';
import { Brand } from './Brand';
import { profile, certifications } from '../data/profile';
import { projects } from '../data/projects';
import { IconTile } from './Icon';
import { coreStack } from '../data/profile';

const ArrowOut = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
       strokeLinecap="round" strokeLinejoin="round" className="out" aria-hidden="true">
    <path d="M7 17 17 7M9 7h8v8" />
  </svg>
);

export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="foot-main mat">
          <div className="foot-brand">
            <Brand />
            <p className="foot-role">{profile.role}</p>
            <p className="foot-place">{profile.location} · open to remote</p>

            <div className="foot-stack" aria-label="Core stack">
              {coreStack.map(id => <IconTile key={id} id={id} small />)}
            </div>

            <ul className="foot-certs">
              {certifications.slice(0, 3).map(c => (
                <li key={c.name}><span className="chip">{c.name}</span></li>
              ))}
            </ul>
          </div>

          <nav className="foot-links" aria-label="Footer">
            <div className="foot-col">
              <h2>Site</h2>
              <Link to="/work">Work</Link>
              <Link to="/skills">Skills</Link>
              <Link to="/experience">Experience</Link>
              <Link to="/about">About</Link>
            </div>

            <div className="foot-col">
              <h2>Selected work</h2>
              {projects.slice(0, 4).map(p => (
                <Link key={p.slug} to={`/work/${p.slug}`}>{p.client}</Link>
              ))}
            </div>

            <div className="foot-col">
              <h2>Contact</h2>
              <Link to="/contact">Get in touch</Link>
              <a href={`mailto:${profile.email}`}>Email</a>
              <a href={profile.linkedin} target="_blank" rel="noreferrer noopener">
                LinkedIn<ArrowOut />
              </a>
              <a className="foot-resume" href={profile.resumeUrl} download>
                Résumé
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                     strokeLinecap="round" strokeLinejoin="round" className="out" aria-hidden="true">
                  <path d="M12 4v11m0 0 4-4m-4 4-4-4M5 19h14" />
                </svg>
              </a>
            </div>
          </nav>
        </div>

        <div className="foot-bottom">
          <span>© {new Date().getFullYear()} {profile.name}</span>
          <span className="mono">Built with glass · tested with Playwright</span>
        </div>
      </div>
    </footer>
  );
}
