import { useEffect, useState } from 'react';

type Theme = 'light' | 'dark';

function current(): Theme {
  return (document.documentElement.getAttribute('data-theme') as Theme) ?? 'light';
}

/**
 * Sits on the bar at every width, so the theme is always one tap away.
 *
 * The shape follows Roman Klčo's 3D toggle: a recessed pill, a raised knob, and
 * the mode spelled out in glowing type inside the track — amber on near-black
 * for dark, white-blue on pale for light. That piece is a Blender render, so
 * there is no source to take and no way to reproduce raytraced reflections in
 * CSS; this is the same idea built out of gradients, inset shadows and a small
 * rotateX, which is what a nav bar can actually carry.
 *
 * Both words are in the DOM and cross-fade. Swapping a single text node would
 * pop, and the knob would arrive before the label caught up.
 */
export function ThemeToggle() {
  // index.html sets the attribute before first paint, so there is no flash.
  const [theme, setTheme] = useState<Theme>(current);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('theme', theme);
    } catch {
      // Safari private mode throws on write; the toggle still works this session.
    }
  }, [theme]);

  const next: Theme = theme === 'dark' ? 'light' : 'dark';
  // The accessible name has to CONTAIN the visible word. axe's
  // label-content-name-mismatch is not pedantry here: the track reads DARK, so
  // a voice-control user says "click DARK" — with a name of only
  // "Switch to light appearance" that matches nothing and the control is
  // unreachable. Naming the state first fixes that and reads better anyway.
  const state = theme === 'dark' ? 'Dark' : 'Light';
  const label = `${state} mode. Switch to ${next} appearance`;

  return (
    <button
      className="theme-icon tgl"
      onClick={() => setTheme(next)}
      aria-label={label}
      title={label}
      data-testid="theme-toggle"
    >
      <span className="tgl-track" aria-hidden="true">
        <span className="tgl-word w-dark">DARK</span>
        <span className="tgl-word w-light">LIGHT</span>
        <span className="tgl-knob" />
      </span>
    </button>
  );
}
