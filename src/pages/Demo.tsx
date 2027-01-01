import { useCallback, useEffect, useRef, useState } from 'react';
import { SectionHead } from '../components/SectionHead';
import { usePageTitle } from '../usePageTitle';
import {
  allSteps, defects, initialApp, stageOf, stages,
  type AppState, type DefectId, type StageId,
} from '../data/demo';

type Phase = 'idle' | 'running' | 'passed' | 'failed';

const prefersReduced = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Index of the first step of each stage, for the rail and the listing. */
const firstIndexOf = (id: StageId) => {
  let n = 0;
  for (const s of stages) {
    if (s.id === id) return n;
    n += s.steps.length;
  }
  return 0;
};

/* ── the three live panels ─────────────────────────────── */

function Browser({ app }: { app: AppState }) {
  return (
    <div className="sut" data-testid="sut" data-screen={app.screen}>
      <div className="sut-bar">
        <span className="sut-dots"><i /><i /><i /></span>
        <span className="sut-url mono">shop.example.com/sign-in</span>
      </div>
      <div className="sut-body">
        {app.screen === 'login' && (
          <div className="sut-form">
            <h3>Sign in</h3>
            <label className={app.focused === 'email' ? 'is-focused' : undefined}>
              <span>Email</span>
              <output>{app.email || <i className="ph">you@example.com</i>}</output>
            </label>
            <label className={app.focused === 'password' ? 'is-focused' : undefined}>
              <span>Password</span>
              <output>{app.password || <i className="ph">••••••••</i>}</output>
            </label>
            <button
              type="button"
              className={`sut-btn${app.focused === 'signin' ? ' is-target' : ''}`}
              disabled={!app.signInEnabled}
            >
              Sign in
            </button>
            {!app.signInEnabled && (
              <p className="sut-note">This button is disabled — that is the injected defect.</p>
            )}
          </div>
        )}
        {app.screen === 'loading' && (
          <div className="sut-wait"><span className="sut-spin" aria-hidden="true" /><p>Signing in…</p></div>
        )}
        {app.screen === 'dashboard' && (
          <div className="sut-cart">
            <h3>Your cart</h3>
            <div className="sut-line"><span>Annual licence</span><span className="mono">£480.00</span></div>
            <div className="sut-line"><span>Support</span><span className="mono">£120.00</span></div>
            <div className="sut-line is-total"><span>Total</span><span className="mono">£600.00</span></div>
            <button type="button" className="sut-btn">{app.orderLabel}</button>
          </div>
        )}
        {app.screen === 'confirmed' && (
          <div className="sut-done">
            <span className="sut-tick" aria-hidden="true">✓</span>
            <h3>Order confirmed</h3>
            <p className="mono">#AC-20481</p>
          </div>
        )}
      </div>
    </div>
  );
}

function Wire({ app }: { app: AppState }) {
  return (
    <div className="sut" data-testid="sut-api">
      <div className="sut-bar">
        <span className="sut-dots"><i /><i /><i /></span>
        <span className="sut-url mono">api.example.com</span>
      </div>
      <div className="sut-body is-wire">
        {app.calls.length === 0 && <p className="sut-idle">No requests yet.</p>}
        <ul className="wire">
          {app.calls.map((c, i) => (
            <li key={i} className={c.ok ? 'ok' : 'bad'}>
              <span className="wire-m mono">{c.method}</span>
              <span className="wire-p mono">{c.path}</span>
              <span className="wire-s mono">{c.status}</span>
              <span className="wire-n">{c.note}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Pipeline({ app, blocked }: { app: AppState; blocked: boolean }) {
  return (
    <div className="sut" data-testid="sut-ci">
      <div className="sut-bar">
        <span className="sut-dots"><i /><i /><i /></span>
        <span className="sut-url mono">actions · main</span>
      </div>
      <div className="sut-body is-ci">
        <ul className="jobs">
          {app.jobs.map(j => (
            <li key={j.name} className={`is-${j.state}`}>
              <span className="job-dot" aria-hidden="true">
                {j.state === 'ok' ? '✓' : j.state === 'bad' ? '✕' : j.state === 'skip' ? '–' : '○'}
              </span>
              <span>{j.name}</span>
              <span className="job-state">{j.state === 'skip' ? 'skipped' : j.state === 'ok' ? 'passed' : ''}</span>
            </li>
          ))}
        </ul>
        {blocked && (
          <p className="ci-blocked" data-testid="deploy-blocked">
            Deploy blocked. The gate failed, so nothing reached production.
          </p>
        )}
      </div>
    </div>
  );
}

export function Demo() {
  // usePageTitle appends the name itself
  usePageTitle('Run the pipeline');

  const [defect, setDefect] = useState<DefectId>('none');
  const [phase, setPhase] = useState<Phase>('idle');
  const [at, setAt] = useState(-1);
  const [failedAt, setFailedAt] = useState<number | null>(null);
  const [app, setApp] = useState<AppState>(initialApp);
  const [error, setError] = useState<string | null>(null);
  const [log, setLog] = useState<{ say: string; ok: boolean }[]>([]);
  const timers = useRef<number[]>([]);

  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => clearTimers, []);

  const reset = useCallback(() => {
    clearTimers();
    setPhase('idle'); setAt(-1); setFailedAt(null);
    setApp(initialApp); setError(null); setLog([]);
  }, []);

  const run = useCallback(() => {
    clearTimers();
    setPhase('running'); setAt(-1); setFailedAt(null); setError(null); setLog([]);

    // Rebuilt from the initial state each run rather than mutated in place, so
    // a second run after a failure cannot inherit half the first.
    let state: AppState = { ...initialApp, jobs: initialApp.jobs.map(j => ({ ...j })), calls: [] };
    setApp(state);

    const quick = prefersReduced();
    let elapsed = 0;

    allSteps.forEach((step, i) => {
      elapsed += quick ? 1 : step.ms;
      timers.current.push(
        window.setTimeout(() => {
          setAt(i);
          const why = step.fails?.(state, defect) ?? null;

          if (why) {
            state = { ...state, ...(step.apply?.(state, defect) ?? {}) };
            // Everything downstream is skipped, which is the whole argument:
            // the deploy does not happen because an earlier stage failed.
            state = { ...state, jobs: state.jobs.map(j => ({ ...j, state: j.state === 'ok' ? 'ok' : 'skip' })) };
            setApp(state);
            setLog(l => [...l, { say: step.say, ok: false }]);
            setError(why);
            setFailedAt(i);
            setPhase('failed');
            clearTimers();
            return;
          }

          state = { ...state, ...(step.apply?.(state, defect) ?? {}) };
          setApp(state);
          setLog(l => [...l, { say: step.say, ok: true }]);
          if (i === allSteps.length - 1) setPhase('passed');
        }, elapsed),
      );
    });
  }, [defect]);

  const running = phase === 'running';
  const chosen = defects.find(d => d.id === defect)!;
  const activeStage: StageId =
    at < 0 ? 'ui' : stageOf(failedAt ?? at);

  const active = stages.find(s => s.id === activeStage)!;
  const base = firstIndexOf(activeStage);

  const stageState = (id: StageId) => {
    const start = firstIndexOf(id);
    const end = start + stages.find(s => s.id === id)!.steps.length - 1;
    if (failedAt !== null) {
      if (failedAt >= start && failedAt <= end) return 'failed';
      return failedAt < start ? 'skipped' : 'passed';
    }
    if (at < start) return 'pending';
    if (at > end || phase === 'passed') return 'passed';
    return 'running';
  };

  return (
    <>
      <section className="page-top">
        <SectionHead
          as="h1"
          kicker="Run the pipeline"
          title="Break the app. Watch the deploy stop."
          blurb={
            'Browser tests, then the API behind them, then CI/CD. Inject a defect and the ' +
            'pipeline halts at the stage that notices — production never gets the build.'
          }
        />
      </section>

      <section className="demo">
        <div className="demo-controls mat">
          <div className="demo-actions">
            <button className="btn btn-p" onClick={run} disabled={running} data-testid="demo-run">
              ▶ {running ? 'Running…' : 'Run pipeline'}
            </button>
            <button className="btn btn-s" onClick={reset} data-testid="demo-reset">↺ Reset</button>
          </div>

          <fieldset className="demo-defects" disabled={running}>
            <legend>Inject a defect</legend>
            {defects.map(d => (
              <label key={d.id} className={defect === d.id ? 'is-on' : undefined}>
                <input
                  type="radio" name="defect" value={d.id}
                  checked={defect === d.id}
                  onChange={() => { setDefect(d.id); reset(); }}
                  data-testid={`defect-${d.id}`}
                />
                <span>{d.label}</span>
              </label>
            ))}
          </fieldset>
          <p className="demo-blurb">{chosen.blurb}</p>
        </div>

        {/* the rail: three stages, in order, with what happened to each */}
        <ol className="rail" data-testid="rail">
          {stages.map((s, i) => {
            const st = stageState(s.id);
            return (
              <li key={s.id} className={`is-${st}`} data-testid={`stage-${s.id}`} data-state={st}>
                <span className="rail-n" aria-hidden="true">
                  {st === 'passed' ? '✓' : st === 'failed' ? '✕' : st === 'skipped' ? '–' : i + 1}
                </span>
                <span className="rail-t">
                  <strong>{s.label}</strong>
                  <small>{s.tool}</small>
                </span>
              </li>
            );
          })}
        </ol>

        {/* Only the running stage is on screen. Showing all three listings and
            two panels at once made the widget about 1400px tall, so the thing
            it is demonstrating happened below the fold. The rail above already
            says which stage we are in; this shows what that stage is doing. */}
        <div className="demo-grid">
          <div className="demo-code mat">
            <header>
              <span className="mono">{active.file}</span>
              <span className={`demo-state is-${phase}`} data-testid="demo-status" role="status">
                {phase === 'idle' ? 'Ready'
                  : phase === 'running' ? 'Running'
                  : phase === 'passed' ? 'Passed' : 'Failed'}
              </span>
            </header>

            <div
              className="demo-scroll"
              /* Capping the height made this scroll, and a scrollable region
                 that cannot take focus is unreachable by keyboard — the lines
                 below the fold would simply not exist for anyone arrowing
                 through the page. */
              tabIndex={0}
              role="group"
              aria-label={`${active.label} — ${active.file}`}
            >
              <ol className="demo-lines">
                {active.steps.map((s, j) => {
                  const i = base + j;
                  const bad = i === failedAt;
                  const done = failedAt === null ? i <= at && at >= 0 : i < failedAt;
                  const here = i === at && phase === 'running';
                  const skipped = failedAt !== null && i > failedAt;
                  return (
                    <li
                      key={s.code}
                      className={`${here ? 'is-here ' : ''}${done ? 'is-done ' : ''}${bad ? 'is-bad ' : ''}${skipped ? 'is-skip' : ''}`}
                      data-testid={`line-${i}`}
                    >
                      <span className="gut" aria-hidden="true">
                        {bad ? '✕' : done ? '✓' : skipped ? '–' : here ? '›' : j + 1}
                      </span>
                      <code className="mono">{s.code}</code>
                    </li>
                  );
                })}
              </ol>
              {error && <pre className="demo-error mono" data-testid="demo-error">{error}</pre>}
            </div>
          </div>

          <div className="demo-app">
            {activeStage === 'ui' && <Browser app={app} />}
            {activeStage === 'api' && <Wire app={app} />}
            {activeStage === 'cicd' && <Pipeline app={app} blocked={phase === 'failed'} />}
            <ul
              className="demo-log"
              data-testid="demo-log"
              /* tabIndex so the capped, scrolling list is reachable by keyboard.
                 No role="log": it replaces the implicit list role, which leaves
                 every <li> an orphan and is itself an axe violation. */
              tabIndex={0}
              aria-label="Run log"
            >
              {log.map((l, i) => (
                <li key={i} className={l.ok ? 'ok' : 'bad'}>
                  <span aria-hidden="true">{l.ok ? '✓' : '✕'}</span> {l.say}
                </li>
              ))}
              {phase === 'idle' && <li className="hint">Press Run pipeline to start.</li>}
            </ul>
          </div>
        </div>

        {/* One strip rather than a second CI panel: the failure already has a
            stage, and what matters downstream is only that nothing shipped. */}
        {phase === 'failed' && (
          <p className="ci-blocked is-strip" data-testid="deploy-blocked">
            Deploy blocked — the {stages.find(st => st.id === stageOf(failedAt ?? 0))!.label}
            {' '}stage failed, so the remaining stages were skipped and nothing reached production.
          </p>
        )}

        <p className="demo-foot">
          One of these never shows in the browser at all: the page renders correctly while the
          response quietly stops matching its contract. Different stages catch different things.
        </p>
      </section>
    </>
  );
}
