import type { IconId } from '../components/IconSprite';

export type Role = {
  company: string;
  title: string;
  period: string;
  clients: string;
  icons: IconId[];
  /** Project slugs covered by this role. */
  projects: string[];
};

export const roles: Role[] = [
  {
    company: 'iBOSS Tech Solutions (Scalong)',
    title: 'AI QA Engineer',
    period: 'Jun 2026 — Present',
    clients: 'MidChains, Scalong Org GPT',
    icons: ['appium', 'claude', 'jira'],
    projects: ['midchains', 'scalong-org-gpt'],
  },
  {
    company: 'Hexaware Technologies',
    title: 'Automation Test Engineer',
    period: 'Jun 2022 — May 2026',
    clients: 'Meta, Bajaj Healthcare, Yes Bank',
    icons: ['playwright', 'selenium', 'azure'],
    projects: ['meta', 'bajaj-healthcare', 'yes-bank'],
  },
];
