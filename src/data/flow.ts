import type { IconId } from '../components/IconSprite';

/**
 * The automation pipeline, written for someone who has never tested software.
 * Every `plain` line avoids jargon; `manual` says what a person would do instead.
 */
export type Stage = {
  id: string;
  short: string;
  title: string;
  /** One line under the title, as on the node card. */
  caption: string;
  icon: IconId;
  tone: 'web' | 'api' | 'mobile' | 'ai' | 'ci';
  /** Position in the constellation on wide screens. */
  slot: 'tl' | 'ml' | 'bl' | 'tr' | 'mr' | 'br';
  /** How far it drifts with the cursor — bigger reads as closer. */
  depth: number;
  plain: string;
  manual: string;
  auto: string;
};

export const stages: Stage[] = [
  {
    id: 'cases',
    short: 'TC',
    title: 'Test cases',
    caption: 'Design & coverage',
    icon: 'cucumber',
    tone: 'web',
    slot: 'tl',
    depth: 1,
    plain: 'First we write down what "working" actually means — every button, every journey, every way it could go wrong.',
    manual: 'A person reads the spec and writes the steps into a document.',
    auto: 'Those same steps become code, so they can run unattended, forever.',
  },
  {
    id: 'web',
    short: 'WEB',
    title: 'Browser tests',
    caption: 'Playwright · 3 engines',
    icon: 'playwright',
    tone: 'web',
    slot: 'ml',
    depth: 1.3,
    plain: 'A real browser opens the site and clicks through it — logging in, scrolling, filling forms — exactly like a person would.',
    manual: 'Someone clicks through every screen by hand, in every browser.',
    auto: 'Three browsers at once, unattended, in seconds.',
  },
  {
    id: 'api',
    short: 'API',
    title: 'API checks',
    caption: 'Contract validation',
    icon: 'postman',
    tone: 'api',
    slot: 'tr',
    depth: 1.1,
    plain: 'Behind every screen the app is talking to a server. These checks listen to that conversation and catch a wrong answer before it ever reaches a screen.',
    manual: 'Hard to do by hand at all — you can only see what the screen shows you.',
    auto: 'Every response checked directly, including the ones no screen displays.',
  },
  {
    id: 'mobile',
    short: 'APP',
    title: 'Mobile tests',
    caption: 'Appium · devices',
    icon: 'appium',
    tone: 'mobile',
    slot: 'bl',
    depth: 1.2,
    plain: 'The same journeys, driven on real iPhones and Android phones, because a phone can break in ways a laptop never will.',
    manual: 'A person with a drawer full of handsets, repeating the same taps.',
    auto: 'Many devices driven in parallel from one suite.',
  },
  {
    id: 'ai',
    short: 'AI',
    title: 'AI evaluation',
    caption: 'LLM quality checks',
    icon: 'claude',
    tone: 'ai',
    slot: 'mr',
    depth: 1.35,
    plain: 'When a product answers in its own words, "correct" is not a simple yes or no. These checks judge whether the answer is accurate and actually grounded in the source.',
    manual: 'Someone reads answers one at a time and forms an opinion.',
    auto: 'Scored consistently against the source material, every run.',
  },
  {
    id: 'ci',
    short: 'CI',
    title: 'CI / CD',
    caption: 'Ship with confidence',
    icon: 'azure',
    tone: 'ci',
    slot: 'br',
    depth: 1.25,
    plain: 'This is the part that changes everything. The whole suite runs automatically each time a developer changes the code — so a bug is caught minutes after it is written, not weeks later.',
    manual: 'Testing happens at the end, once, under deadline pressure.',
    auto: 'Testing happens continuously, before anyone else is affected.',
  },
];

/** The race shown when you press Run. Durations are real-world, from the CV. */
export const comparison = {
  manual: {
    label: 'By hand',
    time: '3 days',
    detail: 'One person, one browser at a time, once per release',
    seconds: 3 * 24 * 60 * 60,
  },
  automated: {
    label: 'This suite',
    time: '41 seconds',
    detail: '6 workers in parallel, on every single commit',
    seconds: 41,
  },
  /** Headline facts for the strip under the race. */
  facts: [
    { value: '6,300×', label: 'faster per run' },
    { value: '35–40%', label: 'less manual regression' },
    { value: 'Every commit', label: 'instead of once a release' },
  ],
};

export const specLines = [
  { spec: 'auth.spec.js', test: 'login · valid credentials', ms: '842ms', stage: 'web' },
  { spec: 'api.spec.js', test: 'intercept + mock payload', ms: '311ms', stage: 'api' },
  { spec: 'onboarding.spec.js', test: 'KYC · multi-currency', ms: '2.0s', stage: 'mobile' },
  { spec: 'rag.spec.js', test: 'grounding · retrieval quality', ms: '1.4s', stage: 'ai' },
];

/** Bottom legend, grouping the stages by what they cover. */
export const legend = [
  { tone: 'web', label: 'Browser automation' },
  { tone: 'api', label: 'API & mobile' },
  { tone: 'ai', label: 'AI quality' },
] as const;
