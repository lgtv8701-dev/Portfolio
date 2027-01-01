import type { IconId } from '../components/IconSprite';

export type Project = {
  slug: string;
  client: string;
  domain: string;
  /** Filter group on the Work page. */
  category: 'Fintech' | 'Social' | 'AI' | 'Health' | 'Banking';
  role: string;
  period: string;
  icons: IconId[];
  summary: string;
  meta: { value: string; label: string }[];
  stack: string[];
  context: string;
  challenge: string;
  approach: string[];
  outcome: string[];
};

export const projects: Project[] = [
  {
    slug: 'midchains',
    client: 'MidChains',
    domain: 'Fintech · Digital assets',
    category: 'Fintech',
    role: 'AI QA Engineer',
    period: 'Jun 2026 — Present',
    icons: ['appium', 'playwright', 'jira'],
    summary:
      'Admin and client portals, web and mobile. UAT and defect management for multi-currency ' +
      'banking flows, plus an Appium framework ported from existing Playwright coverage.',
    meta: [
      { value: '5', label: 'banking flows' },
      { value: 'Java', label: '+ POM' },
    ],
    stack: ['Playwright', 'Appium', 'Java', 'TestNG', 'Maven', 'Jira (Atlassian MCP)', 'Claude Code'],
    context:
      'MidChains runs a digital-asset and banking platform with two surfaces: an Admin Portal on ' +
      'web, and a Client Portal on both web and mobile. Both carry real money movement, so a defect ' +
      'that reaches production is expensive in a way most consumer bugs are not.',
    challenge:
      'Coverage existed on web through Playwright, but the mobile client had none — and the flows ' +
      'that mattered most, multi-currency transfers and KYC, were exactly the ones with the highest ' +
      'cost of failure. Manual UAT was absorbing the team.',
    approach: [
      'Ran manual and live UAT across both portals, logging defects through Jira via the Atlassian MCP integration across epics covering bank and wallet info, AP-CP flow testing, multi-currency support, KYC, and CAPTCHA and rate-limiting.',
      'Authored Excel test-case workbooks for the multi-currency banking flows: internal transfer, domestic withdrawal, international transfer, whitelist account and create account.',
      'Built Appium mobile automation in Java on a Page Object Model, converting existing Playwright and JavaScript coverage into a mobile framework run through Maven Surefire.',
      'Used AI-assisted workflows for documentation and root-cause analysis, including a Playwright framework architecture reference covering 22 topics across five architectural layers.',
    ],
    outcome: [
      'Onboarding flows now covered by mobile automation rather than manual passes.',
      'Formal sanity-check reports and test plans produced for each release cycle.',
      'Self-healing locator techniques applied to cut flakiness across web and mobile suites.',
    ],
  },
  {
    slug: 'meta',
    client: 'Meta — Facebook & Instagram',
    domain: 'Social · Scale',
    category: 'Social',
    role: 'Automation Test Engineer',
    period: 'Jan 2024 — May 2026',
    icons: ['playwright', 'azure', 'cucumber'],
    summary:
      '100+ Playwright scripts over authentication, navigation and content journeys across three ' +
      'browser engines, wired into Azure DevOps with Allure reporting.',
    meta: [
      { value: '100+', label: 'specs' },
      { value: '40%', label: 'faster' },
    ],
    stack: ['Playwright', 'JavaScript', 'TypeScript', 'Playwright API testing', 'Cucumber',
      'Azure DevOps', 'Allure', 'GitHub Copilot'],
    context:
      'Facebook and Instagram at consumer scale. Test surfaces change constantly, and a suite that ' +
      'breaks on every redesign is worse than no suite, because the team stops trusting it.',
    challenge:
      'Regression was consuming whole weeks of manual effort. The existing coverage was slow, ' +
      'serial, and brittle around the hard parts of the DOM — iframes, shadow DOM and pop-ups.',
    approach: [
      'Designed and maintained 100+ Playwright scripts across authentication, navigation, content interactions and form validation, running on Chromium, Firefox and WebKit.',
      'Built a Page Object Model framework with fixtures and hooks, so a selector change touches one file rather than fifty.',
      'Added Cucumber and Gherkin scenarios to keep requirements traceable between QA, developers and business stakeholders.',
      'Implemented API testing with network interception and mocking for data setup, pairing API responses with UI assertions.',
      'Configured headless and parallel execution across browser contexts, and integrated the suite into Azure DevOps with Allure reporting.',
    ],
    outcome: [
      'Suite runtime down 40% through parallel execution and headless configuration.',
      'Manual regression effort down 35–40% once the suite ran inside CI/CD.',
      'Mentored a team of 12 QA engineers on coding standards, reviews and sprint-aligned delivery.',
    ],
  },
  {
    slug: 'scalong-org-gpt',
    client: 'Scalong Org GPT',
    domain: 'Internal AI tooling',
    category: 'AI',
    role: 'AI QA Engineer (Contributor)',
    period: 'Jun 2026 — Present',
    icons: ['claude', 'confluence', 'github'],
    summary:
      'Validating an internal QA assistant end to end — requirement comprehension, generated ' +
      'automation code, and RAG grounding against internal documentation.',
    meta: [
      { value: 'LLM', label: '+ RAG eval' },
      { value: '4', label: 'integrations' },
    ],
    stack: ['Prompt engineering', 'LLM testing', 'RAG', 'Jira', 'GitHub', 'Confluence', 'CI/CD'],
    context:
      "Scalong built an internal assistant on the organisation's own knowledge, tools and workflows, " +
      'meant to support QA from requirement understanding through defect analysis and reporting.',
    challenge:
      'An assistant that writes tests has to be tested itself. A plausible-looking test case that ' +
      'misreads a requirement is more dangerous than no test case, because it looks like coverage.',
    approach: [
      'Validated the assistant’s reading of BRDs, PRDs and user stories, and the test scenarios, cases and regression suites it generated from them.',
      'Reviewed AI-generated Playwright and Appium code for correctness, coverage and maintainability.',
      'Ran LLM and RAG testing against internal project and QA documentation, assessing response accuracy, retrieval quality and grounding.',
      'Checked integrations with Jira, GitHub, Confluence and CI/CD pipelines, and the assistant’s analysis of historical defects for risk-based prioritisation.',
    ],
    outcome: [
      'Coverage gaps the assistant could and could not find, documented for the QA function.',
      'Prompt engineering applied to raise output quality for QA-specific use cases.',
      'AI-assisted bug analysis and root-cause suggestions evaluated against real defects.',
    ],
  },
  {
    slug: 'bajaj-healthcare',
    client: 'Bajaj Healthcare',
    domain: 'Health insurance',
    category: 'Health',
    role: 'Automation Test Engineer',
    period: 'Nov 2022 — Dec 2023',
    icons: ['selenium', 'java', 'jenkins'],
    summary:
      'Selenium and Java automation for policy management and claims workflows, integrated with ' +
      'Jenkins for continuous testing across releases.',
    meta: [
      { value: 'Grid', label: 'parallel runs' },
      { value: 'TestNG', label: '+ POM' },
    ],
    stack: ['Java', 'Selenium WebDriver', 'TestNG', 'Maven', 'POM', 'Jenkins', 'Selenium Grid'],
    context:
      "Bajaj Health Insurance's digital platform, covering policy management and claims — long " +
      'multi-step workflows where a single broken step blocks a customer from being insured.',
    challenge:
      'Regression cycles were long, and the critical journeys — enrolment, premium calculation, ' +
      'renewals, claims — all needed to run against several browsers and environments.',
    approach: [
      'Developed Selenium WebDriver scripts in Java with TestNG and a Page Object Model, using explicit and implicit waits for reliable element interaction.',
      'Configured Selenium Grid for parallel execution across browsers and environments.',
      'Automated registration, policy enrolment, premium calculation, renewals and claims processing with data-driven tests.',
      'Created reusable page classes, utilities and hooks to cut duplication.',
    ],
    outcome: [
      'Regression cycle time reduced through parallel execution on Grid.',
      'Functional, regression, smoke and sanity coverage across multiple releases.',
      'Automation wired into Maven and Jenkins for scheduled regression runs.',
    ],
  },
  {
    slug: 'yes-bank',
    client: 'Yes Bank',
    domain: 'Core banking',
    category: 'Banking',
    role: 'QA Engineer',
    period: 'Jun 2022 — Oct 2022',
    icons: ['postman', 'jira'],
    summary:
      '300+ test cases across core banking modules — account lifecycle, KYC validation, ' +
      'NEFT/RTGS/IMPS transfers and loan management.',
    meta: [
      { value: '300+', label: 'test cases' },
      { value: 'CBS', label: 'modules' },
    ],
    stack: ['Jira', 'Oracle SQL', 'Postman'],
    context:
      "Yes Bank's digital banking applications. The first role of a QA career, on systems where " +
      'correctness is regulated, not just desirable.',
    challenge:
      'Core banking workflows carry compliance requirements, so test cases had to map to banking ' +
      'requirements explicitly and evidence had to be unambiguous.',
    approach: [
      'Performed manual functional, regression and sanity testing across core banking modules.',
      'Designed and executed 300+ test cases for CBS modules: account opening and closure, KYC validation, NEFT/RTGS/IMPS transfers and loan lifecycle management.',
      'Logged defects in Jira with clear evidence, mapped to banking requirements.',
      'Debugged Selenium scripts and API failures using logs and backend validation.',
    ],
    outcome: [
      'Core banking workflows validated for accuracy and stability across releases.',
      'Grounding in banking process and compliance basics that carried into later fintech work.',
    ],
  },
];

export const projectBySlug = (slug: string) => projects.find(p => p.slug === slug);

export const categories = ['All', 'Fintech', 'Social', 'AI', 'Health', 'Banking'] as const;
