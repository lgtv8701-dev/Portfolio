export type ApproachItem = { n: string; title: string; body: string };

export const approach: ApproachItem[] = [
  {
    n: '01',
    title: 'Stability before coverage',
    body:
      'A suite nobody trusts gets ignored. Robust locators, auto-wait, and explicit handling for ' +
      'iframes, shadow DOM and pop-ups come before adding more tests.',
  },
  {
    n: '02',
    title: 'Automation lives in the pipeline',
    body:
      'Tests that only run locally change nothing. Integration into CI/CD with readable reporting ' +
      'is what turned regression from a week into a build step.',
  },
  {
    n: '03',
    title: 'AI is a tool, not a shortcut',
    body:
      'Generated tests still get reviewed for correctness, coverage and maintainability. The same ' +
      'scrutiny applies to the LLM systems themselves.',
  },
];
