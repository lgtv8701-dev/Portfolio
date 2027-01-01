/**
 * The scenario behind the /demo page: one delivery pipeline, run stage by
 * stage, with a live view of whatever each stage is actually touching.
 *
 * End to end here means the whole chain, not one browser script:
 *
 *   1. Browser tests — Playwright drives the UI
 *   2. API checks    — the endpoints behind it, contract included
 *   3. CI / CD       — build, gate, deploy
 *
 * The third stage is the point. Stages 1 and 2 are only worth running because
 * something downstream refuses to ship when they fail, so injecting a defect
 * does not just turn a line red — it stops the pipeline and the deploy never
 * happens. A visitor can watch a renamed button block a release.
 *
 * Everything is deterministic. No browser is driven and no request is made;
 * the timings read as work happening, and the failures are shaped like the
 * ones Playwright and a CI runner really print so they are recognisable.
 */

export type StageId = 'ui' | 'api' | 'cicd';
export type Screen = 'login' | 'loading' | 'dashboard' | 'confirmed';

export type ApiCall = {
  method: string;
  path: string;
  status: number;
  note: string;
  ok: boolean;
};

export type AppState = {
  screen: Screen;
  email: string;
  password: string;
  /** The order button's label — a defect can rename it. */
  orderLabel: string;
  signInEnabled: boolean;
  focused: string | null;
  /** What the API stage has exchanged so far. */
  calls: ApiCall[];
  /** Which CI jobs have finished, and how. */
  jobs: { name: string; state: 'idle' | 'run' | 'ok' | 'bad' | 'skip' }[];
};

export const initialApp: AppState = {
  screen: 'login',
  email: '',
  password: '',
  orderLabel: 'Place order',
  signInEnabled: true,
  focused: null,
  calls: [],
  jobs: [
    { name: 'install', state: 'idle' },
    { name: 'build', state: 'idle' },
    { name: 'quality gate', state: 'idle' },
    { name: 'deploy', state: 'idle' },
  ],
};

export type DefectId =
  | 'none' | 'disabled-button' | 'slow-api' | 'renamed-label' | 'contract-drift';

export const defects: { id: DefectId; label: string; blurb: string; stage: StageId | null }[] = [
  {
    id: 'none', stage: null, label: 'Ship it as built',
    blurb: 'Every stage passes and the pipeline deploys.',
  },
  {
    id: 'disabled-button', stage: 'ui', label: 'Sign in stays disabled',
    blurb: 'A validation change leaves the button disabled even with valid input. Caught in the browser stage — the API is never reached.',
  },
  {
    id: 'slow-api', stage: 'ui', label: 'Auth call hangs',
    blurb: 'The sign-in request never resolves — the kind of thing a manual pass calls "a bit slow".',
  },
  {
    id: 'renamed-label', stage: 'ui', label: 'Button renamed',
    blurb: '"Place order" becomes "Submit order" in a copy tweak nobody flagged to QA. Nothing is broken; the script is the only thing that notices.',
  },
  {
    id: 'contract-drift', stage: 'api', label: 'API drops a field',
    blurb: 'The UI still works, so the browser stage passes. The response no longer matches the published contract, and only the API stage sees it.',
  },
];

export type Step = {
  /** The line of the spec or the job, shown and highlighted as it runs. */
  code: string;
  /** What it means, in plain language, for the log. */
  say: string;
  ms: number;
  apply?: (s: AppState, d: DefectId) => Partial<AppState>;
  /** Returns the error when this step cannot pass. */
  fails?: (s: AppState, d: DefectId) => string | null;
};

export type Stage = {
  id: StageId;
  label: string;
  tool: string;
  file: string;
  steps: Step[];
};

const job = (s: AppState, name: string, state: AppState['jobs'][number]['state']) =>
  s.jobs.map(j => (j.name === name ? { ...j, state } : j));

export const stages: Stage[] = [
  {
    id: 'ui',
    label: 'Browser tests',
    tool: 'Playwright · chromium',
    file: 'tests/checkout.spec.js',
    steps: [
      {
        code: "await page.goto('/sign-in');",
        say: 'Open the sign-in page',
        ms: 460,
        apply: (_s, d) => ({
          screen: 'login',
          signInEnabled: d !== 'disabled-button',
          orderLabel: d === 'renamed-label' ? 'Submit order' : 'Place order',
        }),
      },
      {
        code: "await page.getByLabel('Email').fill('ada@example.com');",
        say: 'Type the email address',
        ms: 520,
        apply: () => ({ email: 'ada@example.com', focused: 'email' }),
      },
      {
        code: "await page.getByLabel('Password').fill('••••••••');",
        say: 'Type the password',
        ms: 480,
        apply: () => ({ password: '••••••••', focused: 'password' }),
      },
      {
        code: "await page.getByRole('button', { name: 'Sign in' }).click();",
        say: 'Click Sign in',
        ms: 480,
        apply: (_s, d) =>
          d === 'disabled-button' ? { focused: 'signin' } : { screen: 'loading', focused: null },
        // Playwright's actionability check is what catches this: it waits for
        // the control to be enabled rather than clicking a dead button and
        // reporting a pass.
        fails: (_s, d) =>
          d === 'disabled-button'
            ? `TimeoutError: locator.click: Timeout 5000ms exceeded.\n` +
              `Call log:\n` +
              `  - waiting for getByRole('button', { name: 'Sign in' })\n` +
              `  -   locator resolved to <button disabled>Sign in</button>\n` +
              `  - element is not enabled — retrying click action`
            : null,
      },
      {
        code: "await expect(page.getByRole('heading', { name: 'Your cart' })).toBeVisible();",
        say: 'Wait for the cart to load',
        ms: 760,
        apply: (_s, d) => (d === 'slow-api' ? { screen: 'loading' } : { screen: 'dashboard' }),
        fails: (_s, d) =>
          d === 'slow-api'
            ? `TimeoutError: expect(locator).toBeVisible() failed.\n` +
              `Call log:\n` +
              `  - expect.toBeVisible with timeout 5000ms\n` +
              `  - waiting for getByRole('heading', { name: 'Your cart' })\n` +
              `  - page is still showing the loading state`
            : null,
      },
      {
        code: "await page.getByRole('button', { name: 'Place order' }).click();",
        say: 'Place the order',
        ms: 520,
        apply: (_s, d) => (d === 'renamed-label' ? {} : { screen: 'confirmed' }),
        fails: (s, d) =>
          d === 'renamed-label'
            ? `Error: locator.click: Target closed or not found.\n` +
              `Call log:\n` +
              `  - waiting for getByRole('button', { name: 'Place order' })\n` +
              `  - 0 elements match\n` +
              `  - did you mean getByRole('button', { name: '${s.orderLabel}' })?`
            : null,
      },
      {
        code: "await expect(page.getByText('Order confirmed')).toBeVisible();",
        say: 'Confirm the order went through',
        ms: 520,
      },
    ],
  },

  {
    id: 'api',
    label: 'API checks',
    tool: 'request context · OpenAPI',
    file: 'tests/orders.api.spec.js',
    steps: [
      {
        code: "const res = await request.post('/api/orders', { data: order });",
        say: 'Place an order through the API',
        ms: 560,
        apply: s => ({
          calls: [...s.calls, { method: 'POST', path: '/api/orders', status: 201, note: 'created', ok: true }],
        }),
      },
      {
        code: "expect(res.status()).toBe(201);",
        say: 'It answers 201 Created',
        ms: 380,
      },
      {
        code: "await expect(request.post('/api/orders', { data: {} })).toHaveStatus(400);",
        say: 'A empty body is rejected, not accepted',
        ms: 520,
        apply: s => ({
          calls: [...s.calls, { method: 'POST', path: '/api/orders', status: 400, note: 'validation_failed', ok: true }],
        }),
      },
      {
        code: "expect(await res.json()).toMatchSchema(openapi.Order);",
        say: 'The body matches the published contract',
        ms: 620,
        apply: (s, d) => ({
          calls: [
            ...s.calls,
            d === 'contract-drift'
              ? { method: 'GET', path: '/api/orders/AC-20481', status: 200, note: 'missing: total', ok: false }
              : { method: 'GET', path: '/api/orders/AC-20481', status: 200, note: 'matches Order', ok: true },
          ],
        }),
        // The failure the UI cannot see. The page renders fine because it reads
        // a different field; the contract is what every other consumer relies on.
        fails: (_s, d) =>
          d === 'contract-drift'
            ? `Error: expect(received).toMatchSchema(Order)\n` +
              `  - required property 'total' is missing from the response\n` +
              `  - path: #/components/schemas/Order\n` +
              `  - the UI reads 'amount' and renders correctly, so stage 1 passed`
            : null,
      },
      {
        code: "expect(res.headers()['cache-control']).toBe('no-store');",
        say: 'An order response is never cached',
        ms: 420,
      },
    ],
  },

  {
    id: 'cicd',
    label: 'CI / CD',
    tool: 'GitHub Actions',
    file: '.github/workflows/ci.yml',
    steps: [
      {
        code: "- run: npm ci",
        say: 'Install dependencies',
        ms: 560,
        apply: s => ({ jobs: job(s, 'install', 'ok') }),
      },
      {
        code: "- run: npm run build",
        say: 'Build the production bundle',
        ms: 640,
        apply: s => ({ jobs: job(s, 'build', 'ok') }),
      },
      {
        code: "- run: npx playwright test   # all stages must be green",
        say: 'Re-run every check as the gate',
        ms: 720,
        apply: s => ({ jobs: job(s, 'quality gate', 'ok') }),
      },
      {
        code: "- run: vercel deploy --prod",
        say: 'Deploy to production',
        ms: 620,
        apply: s => ({ jobs: job(s, 'deploy', 'ok') }),
      },
    ],
  },
];

/** Which stage a step index belongs to, for the rail. */
export const stageOf = (i: number) => {
  let n = 0;
  for (const s of stages) {
    if (i < n + s.steps.length) return s.id;
    n += s.steps.length;
  }
  return stages[stages.length - 1].id;
};

export const allSteps = stages.flatMap(s => s.steps);
