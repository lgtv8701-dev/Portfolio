import type { IconId } from '../components/IconSprite';

/** The icon grid on the home page and the top of /skills. */
export type StackGroup = { title: string; items: { icon: IconId; label: string }[] };

export const stackGroups: StackGroup[] = [
  {
    title: 'Automation',
    items: [
      { icon: 'playwright', label: 'Playwright' },
      { icon: 'selenium',   label: 'Selenium' },
      { icon: 'appium',     label: 'Appium' },
      { icon: 'cucumber',   label: 'Cucumber' },
      { icon: 'android',    label: 'Android' },
      { icon: 'apple',      label: 'iOS' },
    ],
  },
  {
    title: 'Languages & build',
    items: [
      { icon: 'javascript', label: 'JavaScript' },
      { icon: 'typescript', label: 'TypeScript' },
      { icon: 'java',       label: 'Java' },
      { icon: 'nodejs',     label: 'Node.js' },
      { icon: 'git',        label: 'Git' },
    ],
  },
  {
    title: 'AI & GenAI testing',
    items: [
      { icon: 'claude',     label: 'Claude Code' },
      { icon: 'copilot',    label: 'Copilot' },
      { icon: 'confluence', label: 'Confluence' },
      { icon: 'github',     label: 'GitHub' },
    ],
  },
  {
    title: 'API, CI/CD & reporting',
    items: [
      { icon: 'postman', label: 'Postman' },
      { icon: 'azure',   label: 'Azure DevOps' },
      { icon: 'jenkins', label: 'Jenkins' },
      { icon: 'jira',    label: 'Jira' },
      { icon: 'jmeter',  label: 'JMeter' },
    ],
  },
];

/** The full written skill set on /skills. */
export type SkillCategory = { title: string; skills: string[] };

export const skillCategories: SkillCategory[] = [
  {
    title: 'Automation & testing',
    skills: [
      'Playwright (UI + API automation)',
      'Appium (iOS & Android)',
      'Selenium WebDriver / Selenium Grid',
      'Test automation framework design',
      'Hybrid framework (TestNG + POM + data driven)',
      'BDD framework (Cucumber / Gherkin)',
      'Cross-browser testing (Chromium, Firefox, WebKit)',
    ],
  },
  {
    title: 'AI & GenAI testing',
    skills: [
      'Prompt engineering',
      'AI-assisted Playwright & Appium automation',
      'LLM application testing',
      'RAG application testing',
      'AI test case & test data generation',
      'AI-assisted root cause analysis',
      'AI-powered visual testing',
      'Claude & Claude Code',
      'GitHub Copilot',
      'Planner–Generator–Healer concepts',
      'Self-healing locator concepts',
      'AI-driven test optimisation & flaky test analysis',
      'Playwright MCP (conceptual)',
    ],
  },
  {
    title: 'Programming languages',
    skills: ['JavaScript (ES6+)', 'TypeScript', 'Java'],
  },
  {
    title: 'API & backend testing',
    skills: [
      'Playwright API testing',
      'Postman',
      'REST API validation',
      'JSON request/response validation',
      'Network interception & mocking',
    ],
  },
  {
    title: 'CI/CD & reporting',
    skills: ['Azure DevOps Pipelines', 'Allure', 'Jenkins', 'Webhooks', 'Git', 'Maven'],
  },
  {
    title: 'Database & process',
    skills: ['Oracle SQL', 'Agile / Scrum', 'Defect life cycle management'],
  },
  {
    title: 'Testing types',
    skills: [
      'Functional testing',
      'Smoke, sanity & regression testing',
      'End-to-end (E2E) testing',
      'Integration testing',
      'Performance & load testing (JMeter)',
    ],
  },
];

/** The 2×2 capability grid. */
export type Capability = { icon: IconId; title: string; blurb: string; points: string[] };

export const capabilities: Capability[] = [
  {
    icon: 'playwright',
    title: 'Web automation',
    blurb: 'Playwright frameworks on Page Object Model with fixtures and hooks — built to survive a redesign.',
    points: [
      'JavaScript and TypeScript across Chromium, Firefox and WebKit',
      'Parallel and headless execution, 40% faster suites',
      'Cucumber and Gherkin BDD for requirement traceability',
    ],
  },
  {
    icon: 'appium',
    title: 'Mobile automation',
    blurb: 'Appium suites for iOS and Android in Java, structured with Page Object Model.',
    points: [
      'Onboarding and transaction flows for fintech apps',
      'Maven Surefire execution',
      'Existing Playwright coverage ported to mobile',
    ],
  },
  {
    icon: 'claude',
    title: 'AI and GenAI quality',
    blurb: 'Testing LLM and RAG applications — and putting AI to work inside the test loop.',
    points: [
      'Response accuracy, retrieval quality and grounding',
      'Planner–Generator–Healer test planning',
      'Self-healing locators and flaky-test analysis',
    ],
  },
  {
    icon: 'azure',
    title: 'API, CI/CD and reporting',
    blurb: 'Backend validation wired into pipelines, with reporting a product manager can read.',
    points: [
      'Playwright API testing, network interception and mocking',
      'Azure DevOps and Jenkins pipelines',
      'Allure reporting, JMeter load testing',
    ],
  },
];

/**
 * Groups the categories into cards for the "Everything, written out" grid.
 *
 * A grid row stretches every card to the height of the tallest one, so a
 * small category sitting beside a large one became a mostly empty box. Anything
 * below `pairUnder` is therefore paired up, and the cards are then ordered
 * heaviest first so a row groups cards of similar height. It works off the
 * content rather than a hand-written list, so adding a category later still
 * packs sensibly.
 */
/**
 * Roughly how much room a category's chips will take.
 *
 * Counting chips is misleading: six one-word chips wrap onto two lines while
 * six sentence-long ones take six. Characters plus a constant for each chip's
 * padding tracks the rendered height far better.
 */
const bulk = (c: SkillCategory) =>
  c.skills.reduce((n, skill) => n + skill.length + 6, 0);

export function packSkillCards(
  cats: SkillCategory[] = skillCategories,
  pairUnder = 80,
): SkillCategory[][] {
  const cards: SkillCategory[][] = [];
  let waiting: SkillCategory | null = null;

  for (const c of cats) {
    if (bulk(c) >= pairUnder) { cards.push([c]); continue; }
    if (waiting) { cards.push([waiting, c]); waiting = null; }
    else waiting = c;
  }
  if (waiting) cards.push([waiting]);

  // Heaviest first. A grid row is as tall as its tallest card, so putting cards
  // of similar volume in the same row is what stops a short one being stretched
  // to match a long one two columns away.
  const size = (card: SkillCategory[]) => card.reduce((n, c) => n + bulk(c), 0);
  return cards.sort((x, y) => size(y) - size(x));
}
