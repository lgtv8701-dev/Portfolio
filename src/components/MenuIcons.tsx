/*
 * From Uiverse.io by nazar-gavrylyk - https://uiverse.io/nazar-gavrylyk/terrible-gecko-91
 * MIT License, Copyright (c) nazar-gavrylyk (Nazar)
 *
 * The menu card that these sit in is adapted from that element. Its icons are
 * Lucide outlines; the user-round and settings paths come straight from the
 * original, the rest are the Lucide shapes that match this site's sections.
 */
type IconProps = { className?: string };

const base = {
  viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round',
  'aria-hidden': true, focusable: 'false',
} as const;

export const IconContact = (p: IconProps) => (
  <svg {...base} {...p}>
    <rect width="20" height="16" x="2" y="4" rx="2" />
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </svg>
);

export const IconDemo = (p: IconProps) => (
  <svg {...base} {...p}>
    <rect width="20" height="16" x="2" y="4" rx="2" />
    <path d="m7 9 3 3-3 3" />
    <path d="M13 15h4" />
  </svg>
);

export const IconWork = (p: IconProps) => (
  <svg {...base} {...p}>
    <path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    <rect width="20" height="14" x="2" y="6" rx="2" />
  </svg>
);

export const IconSkills = (p: IconProps) => (
  <svg {...base} {...p}>
    <path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />
    <path d="m6.08 9.5-3.48 1.59a1 1 0 0 0 0 1.81l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9a1 1 0 0 0 0-1.83L17.92 9.5" />
  </svg>
);

export const IconExperience = (p: IconProps) => (
  <svg {...base} {...p}>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
    <path d="M12 7v5l4 2" />
  </svg>
);

/* the original's user-round, without the plus */
export const IconAbout = (p: IconProps) => (
  <svg {...base} {...p}>
    <path d="M18 21a8 8 0 0 0-16 0" />
    <circle r="5" cy="8" cx="10" />
  </svg>
);

export const IconExternal = (p: IconProps) => (
  <svg {...base} {...p}>
    <path d="M7 17 17 7M9 7h8v8" />
  </svg>
);
