import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { stages, comparison, specLines, legend, type Stage } from '../data/flow';
import { Icon } from './Icon';

type Status = 'idle' | 'running' | 'passed';

const STEP_MS = 620;
const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * An interactive explainer of the automation pipeline, for a reader who has
 * never written a test. The stages orbit the live runner; hovering tilts the
 * scene, and the race at the bottom is the argument for automation in one
 * picture. Layout after the brief's reference composition.
 */
export function AutomationFlow() {
  const [status, setStatus] = useState<Status>('passed');
  const [step, setStep] = useState(specLines.length - 1);
  const [selected, setSelected] = useState<Stage | null>(null);
  const [autoFlow, setAutoFlow] = useState(true);
  /** Stage geometry, re-read only when it can actually have changed. */
  const stageRect = useRef<DOMRect | null>(null);
  const [raceRun, setRaceRun] = useState(false);
  const timer = useRef<number | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const coreRef = useRef<HTMLElement>(null);
  const [wires, setWires] = useState<{ id: string; d: string }[]>([]);
  const [box, setBox] = useState({ w: 1000, h: 560 });

  const stop = () => {
    if (timer.current) window.clearInterval(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);

  const run = useCallback(() => {
    stop();
    setStatus('running');
    setStep(-1);
    setRaceRun(true);
    let i = 0;
    timer.current = window.setInterval(() => {
      setStep(i);
      i += 1;
      if (i >= specLines.length) {
        stop();
        setStatus('passed');
      }
    }, prefersReduced() ? 1 : STEP_MS);
  }, []);

  const reset = useCallback(() => {
    stop();
    setStatus('idle');
    setStep(-1);
    setSelected(null);
    setRaceRun(false);
  }, []);

  /* ── wires, measured rather than hardcoded ──────────────
     The card is min(430px, 56%) wide, so its edge moves with the viewport.
     Fixed viewBox coordinates could not track it and left visible gaps. */
  useLayoutEffect(() => {
    const measure = () => {
      const stage = stageRef.current;
      const core = coreRef.current;
      if (!stage || !core) return;

      const s = stage.getBoundingClientRect();
      const c = core.getBoundingClientRect();
      if (s.width === 0 || c.width === 0) return;
      setBox({ w: s.width, h: s.height });

      const next: { id: string; d: string }[] = [];
      for (const st of stages) {
        const el = stage.querySelector<HTMLElement>(`[data-slot="${st.slot}"]`);
        if (!el) continue;
        const n = el.getBoundingClientRect();
        const left = st.slot.endsWith('l');

        // start at the node's inner edge, end on the card's facing edge
        const x1 = (left ? n.right : n.left) - s.left;
        const y1 = n.top + n.height / 2 - s.top;
        const x2 = (left ? c.left : c.right) - s.left;
        const row = st.slot[0]; // t | m | b
        const y2 =
          row === 'm'
            ? c.top + c.height / 2 - s.top
            : row === 't'
              ? c.top + c.height * 0.22 - s.top
              : c.top + c.height * 0.78 - s.top;

        const dx = (x2 - x1) * 0.55;
        next.push({ id: st.id, d: `M${x1} ${y1} C${x1 + dx} ${y1} ${x2 - dx} ${y2} ${x2} ${y2}` });
      }
      stageRect.current = s;
      setWires(next);
    };

    measure();
    const ro = new ResizeObserver(measure);
    if (stageRef.current) ro.observe(stageRef.current);
    if (coreRef.current) ro.observe(coreRef.current);
    window.addEventListener('resize', measure);
    // the cached rect is viewport-relative, so scrolling invalidates it
    const stale = () => { stageRect.current = null; };
    window.addEventListener('scroll', stale, { passive: true });
    document.fonts?.ready.then(measure).catch(() => {});
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', stale);
    };
  }, []);

  /* ── cursor tilt + per-node parallax ───────────────────── */
  const applyTilt = (rx: number, ry: number) => {
    const el = stageRef.current;
    if (!el) return;
    el.style.setProperty('--rx', `${rx}deg`);
    el.style.setProperty('--ry', `${ry}deg`);
    el.querySelectorAll<HTMLElement>('.fnode').forEach(n => {
      const d = Number(n.dataset.depth || 1);
      n.style.translate = `${ry * d * 1.6}px ${-rx * d * 1.6}px`;
    });
  };

  const onMove = (e: React.PointerEvent) => {
    // Skip touch only. Requiring pointerType === 'mouse' was too strict: pen,
    // and some synthetic/driver events, report an empty type and lost the tilt.
    if (e.pointerType === 'touch' || prefersReduced()) return;

    // Hold the tilt while the pointer is on a stage card. The tilt rotates the
    // whole node container, so a node under the cursor would otherwise be a
    // moving target — hard to click, and never "stable" for a test driver.
    if ((e.target as Element | null)?.closest?.('.fnode')) return;

    const r = stageRect.current ??
      (stageRect.current = stageRef.current?.getBoundingClientRect() ?? null);
    if (!r) return;
    applyTilt((0.5 - (e.clientY - r.top) / r.height) * 7, ((e.clientX - r.left) / r.width - 0.5) * 10);
  };
  const onLeave = () => { stageRect.current = null; applyTilt(0, 0); };

  const done = step + 1;
  const pct = status === 'idle' ? 0 : Math.round((done / specLines.length) * 100);
  const specs = status === 'idle' ? 0 : status === 'running' ? 32 * done : 128;

  return (
    <section className="flowx" aria-labelledby="flowx-title">
      {/* ── toolbar, outside the card ───────────────── */}
      <div className="flowx-bar">
        <h2 id="flowx-title" className="flowx-title">How the automation actually works</h2>
        <div className="flowx-actions">
          <button className="btn btn-p" onClick={run} disabled={status === 'running'} data-testid="flow-run">
            {status === 'running' ? 'Running tests…' : raceRun ? '↻ Run again' : '▶ Run test suite'}
          </button>
          <button className="btn btn-s" onClick={reset} data-testid="flow-reset">↺ Reset</button>
          <button
            className="btn btn-s"
            aria-pressed={autoFlow}
            onClick={() => setAutoFlow(v => !v)}
            data-testid="flow-auto"
          >
            ✦ Auto-flow: {autoFlow ? 'on' : 'off'}
          </button>
        </div>
      </div>

      {/* ── the constellation ───────────────────────── */}
      <div
        className={`flowx-stage${autoFlow ? '' : ' no-flow'}`}
        ref={stageRef}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
      >
        <div className="flowx-halo" aria-hidden="true" />

        <svg className="flowx-wires" viewBox={`0 0 ${box.w} ${box.h}`} aria-hidden="true">
          <defs>
            {/* userSpaceOnUse, not the default objectBoundingBox: a perfectly
                horizontal path has a zero-height bbox, which makes an
                objectBoundingBox gradient degenerate — those two wires
                rendered as nothing at all. */}
            <linearGradient id="wireFlow" gradientUnits="userSpaceOnUse"
                            x1="0" y1="0" x2={box.w} y2={box.h}>
              <stop stopColor="var(--acc-fill)" />
              <stop offset="1" stopColor="#22D3EE" />
            </linearGradient>
          </defs>
          {wires.map((w, i) => (
            <g key={w.id}>
              <path className="glow" d={w.d} />
              <path className="line" d={w.d} />
              <circle className="packet" r="4.5">
                <animateMotion dur={`${2.8 + (stages[i]?.depth ?? 1)}s`} repeatCount="indefinite" path={w.d} />
              </circle>
            </g>
          ))}
        </svg>

        {/* ── runner card ───────────────────────────── */}
        <article className="flowx-core" ref={coreRef}>
          <header className="flowx-core-head">
            <span className="flowx-chrome" aria-hidden="true">
              <i style={{ background: '#FF5F57' }} />
              <i style={{ background: '#FEBC2E' }} />
              <i style={{ background: '#28C840' }} />
            </span>
            <span className="mono t">automation-runner / chromium</span>
            <span className={`flowx-status ${status}`} role="status">
              <span className="dot" aria-hidden="true" />
              {status === 'running' ? 'Running' : status === 'idle' ? 'Ready' : 'Passed'}
            </span>
          </header>

          <div className="flowx-metrics">
            <div><small>SPECS</small><strong>{specs}</strong></div>
            <div><small>FAILED</small><strong>0</strong></div>
            <div><small>WORKERS</small><strong>6</strong></div>
          </div>

          <div
            className="flowx-progress"
            role="progressbar"
            aria-label="Test run progress"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuetext={`${pct}% — ${Math.max(0, done)} of ${specLines.length} specs`}
          >
            <i style={{ width: `${pct}%` }} className={status === 'running' ? 'busy' : undefined} />
          </div>

          <ul className="flowx-specs">
            {specLines.map((l, i) => {
              const state = status === 'idle' ? 'idle' : i <= step ? 'done' : 'waiting';
              return (
                <li key={l.spec} className={state} data-testid={`spec-${i}`}>
                  <span className="mark" aria-hidden="true">{state === 'done' ? '✓' : '·'}</span>
                  <span className="mono nm">{l.spec} › {l.test}</span>
                  <span className="mono ms">{state === 'done' ? l.ms : '—'}</span>
                </li>
              );
            })}
          </ul>
        </article>

        {/* ── orbiting stages ───────────────────────── */}
        <div data-testid="flow-stages" className="flowx-nodes">
          {stages.map((s, i) => {
            const lit = status !== 'idle' && i <= Math.min(done, stages.length - 1);
            return (
              <button
                key={s.id}
                className={`fnode s-${s.slot} t-${s.tone}${selected?.id === s.id ? ' is-open' : ''}${lit ? ' is-lit' : ''}`}
                data-depth={s.depth}
                data-slot={s.slot}
                onClick={() => setSelected(selected?.id === s.id ? null : s)}
                aria-expanded={selected?.id === s.id}
                data-testid={`stage-${s.id}`}
              >
                <span className="fglyph" aria-hidden="true"><Icon id={s.icon} /></span>
                <span className="ftext">
                  <strong>{s.title}</strong>
                  <small>{s.caption}</small>
                </span>
              </button>
            );
          })}
        </div>

        <p className="flowx-hint">Move your cursor to tilt · click a stage to explore <span>✦</span></p>
      </div>

      {/* ── legend ──────────────────────────────────── */}
      <div className="flowx-legend">
        {legend.map(l => (
          <span key={l.label} className={`t-${l.tone}`}><i aria-hidden="true" />{l.label}</span>
        ))}
      </div>

      {/* ── explanation ─────────────────────────────── */}
      <div className="flowx-detail mat" data-testid="flow-detail">
        {selected ? (
          <>
            <h3>{selected.title}</h3>
            <p>{selected.plain}</p>
            <div className="flowx-vs">
              <span className="vs-col vs-manual"><em>By hand</em>{selected.manual}</span>
              <span className="vs-col vs-auto"><em>Automated</em>{selected.auto}</span>
            </div>
          </>
        ) : (
          <>
            <h3>Six stages, one command</h3>
            <p>
              Each stage catches a different kind of problem. Click any one to see what it does —
              and what a person would have to do instead.
            </p>
          </>
        )}
      </div>

      {/* ── the argument ────────────────────────────── */}
      <div className="flowx-race mat" data-testid="flow-race">
        <h3>The same checks, done by hand</h3>
        <div className={`race${raceRun ? ' is-running' : ''}`}>
          <div className="race-row">
            <span className="race-label">{comparison.manual.label}</span>
            <span className="race-bar"><i className="manual" /></span>
            <span className="race-time mono">{comparison.manual.time}</span>
          </div>
          <div className="race-row">
            <span className="race-label">{comparison.automated.label}</span>
            <span className="race-bar"><i className="auto" /></span>
            <span className="race-time mono">{comparison.automated.time}</span>
          </div>
        </div>
        <p className="race-note">
          {comparison.manual.detail} — versus {comparison.automated.detail.toLowerCase()}.
        </p>
        <div className="race-facts">
          {comparison.facts.map(f => (
            <span key={f.label}><strong>{f.value}</strong><small>{f.label}</small></span>
          ))}
        </div>
      </div>
    </section>
  );
}
