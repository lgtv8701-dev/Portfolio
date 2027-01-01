import { Fragment, useEffect, useRef, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router';
import { LiquidIndicator } from './LiquidIndicator';
import { Brand } from './Brand';
import { ThemeToggle } from './ThemeToggle';
import { profile } from '../data/profile';
import {
  IconWork, IconSkills, IconExperience, IconAbout, IconDemo, IconContact, IconExternal,
} from './MenuIcons';

const LINKS = [
  { to: '/work', label: 'Work', Icon: IconWork },
  { to: '/skills', label: 'Skills', Icon: IconSkills },
  { to: '/experience', label: 'Experience', Icon: IconExperience },
  { to: '/about', label: 'About', Icon: IconAbout },
  { to: '/demo', label: 'Demo', Icon: IconDemo },
];

/* The menu card groups the links the way the original element does: two short
   lists, then an accented one. Sliced from LINKS so the bar and the menu can
   never disagree about what the pages are. */
const MENU_GROUPS = [LINKS.slice(0, 2), LINKS.slice(2)];

export function Nav() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const headerRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Close on navigation.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        headerRef.current?.querySelector<HTMLButtonElement>('.menubtn')?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) setOpen(false);
    };

    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    // Move focus into the panel so a keyboard user lands where they expect.
    panelRef.current?.querySelector<HTMLAnchorElement>('a')?.focus();

    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  return (
    <header className="nav" ref={headerRef}>
      <Brand />


      {/* The theme toggle stays on the bar at every width; the page links and
          Contact collapse into the menu below 980px. The toggle leads the
          right-hand group, and its auto margin is what pushes that whole group
          over — everything after it follows. */}
      <ThemeToggle />

      {/* Shown above 980px. Below that — including at high browser zoom, which
          shrinks the CSS viewport — these collapse into the menu below. */}
      <nav className="links lm-group" aria-label="Main">
        {LINKS.map(l => (
          <NavLink key={l.to} to={l.to}>{l.label}</NavLink>
        ))}
        <LiquidIndicator deps={[pathname]} />
      </nav>

      <Link className="btn btn-p contact-btn" to="/contact">Contact</Link>

      <button
        className="iconbtn menubtn"
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
        aria-controls="nav-menu"
        aria-label={open ? 'Close menu' : 'Open menu'}
        data-testid="menu-button"
      >
        {open ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        )}
      </button>

      <div
        className="menu"
        id="nav-menu"
        ref={panelRef}
        hidden={!open}
        data-testid="nav-menu"
      >
        <nav aria-label="Menu" className="menu-card">
          {MENU_GROUPS.map((group, i) => (
            <Fragment key={i}>
              {i > 0 && <div className="menu-sep" />}
              <ul className="menu-list">
                {group.map(({ to, label, Icon }) => (
                  <li key={to}>
                    <NavLink to={to}>
                      <Icon />
                      <span className="menu-label">{label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </Fragment>
          ))}

          {/* The accented last group: the two ways to get in touch. Contact is
              here rather than on the bar because at 375px the bar was the
              brand, the toggle, a pill and a hamburger — four targets in a row
              with nothing between them. */}
          <div className="menu-sep" />
          <ul className="menu-list menu-list-out">
            <li>
              <NavLink to="/contact">
                <IconContact />
                <span className="menu-label">Contact</span>
              </NavLink>
            </li>
            <li>
              <a href={profile.linkedin} target="_blank" rel="noreferrer noopener">
                <IconExternal />
                <span className="menu-label">LinkedIn</span>
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
