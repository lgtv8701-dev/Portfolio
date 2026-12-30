import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * A liquid-metal active-state indicator that flows between the items of a
 * segmented control.
 *
 * Technique inspired by Rafał Staromłyński's "Liquid Metal Animation"
 * (dribbble.com/shots/26943526). Built from scratch for this site's own
 * palette and components — the idea is the iridescent rim plus the squash
 * on travel, which is what reads as liquid rather than as a sliding box.
 *
 * Usage: wrap the items in .lm-group. The active one is found by
 * data-active="true" or aria-current="page".
 */
export function LiquidIndicator({ deps }: { deps: unknown[] }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [moving, setMoving] = useState(false);
  const first = useRef(true);

  /** Measure the active item and put the pill on it. */
  const position = useCallback((animate: boolean) => {
    const el = ref.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;

    // :scope > so a nested span is never picked up instead of the padded link
    const active = parent.querySelector<HTMLElement>(
      ':scope > [data-active="true"], :scope > [aria-current="page"]',
    );
    if (!active) {
      el.style.opacity = '0';
      return;
    }

    const p = parent.getBoundingClientRect();
    const a = active.getBoundingClientRect();
    if (a.width === 0) return; // not laid out yet

    if (!animate) el.style.transition = 'none';
    el.style.opacity = '1';
    el.style.width = `${a.width}px`;
    el.style.height = `${a.height}px`;
    // The squash keyframes need the height in px. They cannot use 999px for the
    // horizontal radius: CSS scales every radius by one factor, the smallest
    // ratio of a side to the radii on it, so a huge horizontal value drags the
    // vertical one down with it and the pill goes square. See liquid.css.
    el.style.setProperty('--lm-h', `${a.height}px`);
    el.style.transform = `translate(${a.left - p.left}px, ${a.top - p.top}px)`;
    if (!animate) {
      // flush, then restore the transition so the next move animates
      void el.offsetWidth;
      el.style.transition = '';
    }
  }, []);

  useLayoutEffect(() => {
    // Don't animate the first placement, only movement between items.
    const animate = !first.current;
    first.current = false;
    position(animate);

    if (!animate) return;
    setMoving(true);
    const t = setTimeout(() => setMoving(false), 420);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, position]);

  useEffect(() => {
    const parent = ref.current?.parentElement;
    if (!parent) return;

    // Items change size when the window resizes or a webfont swaps in; without
    // this the pill stays at whatever width it was first measured at.
    const ro = new ResizeObserver(() => position(false));
    ro.observe(parent);
    for (const child of Array.from(parent.children)) ro.observe(child);

    document.fonts?.ready.then(() => position(false)).catch(() => {});

    return () => ro.disconnect();
  }, [position]);

  return <span ref={ref} className={`lm${moving ? ' is-moving' : ''}`} aria-hidden="true" />;
}
