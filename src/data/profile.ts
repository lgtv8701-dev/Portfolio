import type { IconId } from '../components/IconSprite';

export const profile = {
  name: 'Nikhil Mishra',
  initials: 'NM',
  role: 'SDET & AI QA Automation Engineer',
  location: 'Delhi, India',
  availability: 'Open to SDET & AI QA roles',
  /** Jun 2022 → now. Kept as a number so it stays honest without a yearly edit. */
  yearsExperience: 4.5,

  email: 'nnnikhil8701@gmail.com',
  /** Split so it is not sitting in the raw HTML for scrapers to lift. */
  phoneParts: ['+91', '62021', '47977'],
  linkedin: 'https://www.linkedin.com/in/nikhil-automation-qa',
  resumeUrl: '/Nikhil_Mishra_SDET_QA_Resume.pdf',

  headline: {
    before: 'Test automation for systems where failure is ',
    accent: 'expensive.',
  },
  lede:
    "Four and a half years as an SDET across Meta's consumer platforms and MidChains' " +
    'digital-asset banking stack. Playwright and Appium frameworks, API coverage, CI/CD — ' +
    'and now testing the LLM systems moving into the test loop.',

  clients: ['Meta — Facebook & Instagram', 'MidChains', 'Bajaj Healthcare', 'Yes Bank'],

  education: {
    institution: 'Sir M Visvesvaraya Institute of Technology',
    degree: 'Bachelor of Engineering',
    period: '2018 — 2022',
  },
} as const;

export type Metric = { value: string; label: string; source: string };

export const metrics: Metric[] = [
  { value: '100+',   label: 'Playwright scripts',     source: 'Meta · 2024–2026' },
  { value: '40%',    label: 'Faster suite runtime',   source: 'Parallel + headless' },
  { value: '35–40%', label: 'Less manual regression', source: 'Azure DevOps CI/CD' },
  { value: '12',     label: 'Engineers mentored',     source: 'Hexaware · QA lead' },
];

export type Certification = { name: string; issuer: string };

export const certifications: Certification[] = [
  { name: 'ISTQB Foundation Level',        issuer: 'ISTQB' },
  { name: 'Azure AZ-900',                  issuer: 'Microsoft' },
  { name: 'Postman API Student Expert',    issuer: 'Postman' },
  { name: 'Playwright with JavaScript',    issuer: 'Udemy' },
  { name: 'Selenium WebDriver with Java',  issuer: 'Udemy' },
  { name: 'Apache JMeter Intro/Pro',       issuer: 'BlazeMeter' },
];

export type Award = { title: string; detail: string; when: string };

export const awards: Award[] = [
  {
    title: 'Rockstar of the Month',
    detail: 'Testing efficiency and knowledge-transfer videos on testing technologies.',
    when: 'Hexaware · Nov 2023 & Aug 2024',
  },
  {
    title: 'Ace of the Quarter',
    detail: 'Recognised by the client and team lead for quality assurance work.',
    when: 'Hexaware · Dec 2024',
  },
];

/** Icons shown beside the hero headline. */
export const coreStack: IconId[] = [
  'playwright', 'appium', 'selenium', 'java', 'typescript', 'claude',
];

/** The scrolling strip under the hero. */
export const dayToDay: IconId[] = [
  'playwright', 'selenium', 'appium', 'java', 'javascript', 'typescript',
  'postman', 'azure', 'jenkins', 'jira', 'cucumber', 'claude', 'git',
];
