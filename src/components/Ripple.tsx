import { useEffect, useRef } from 'react';

/**
 * Still water behind the glass. Clicking drops something into it.
 *
 * This is a height-field ripple simulation, the classic two-buffer one: each
 * cell's next height is the average of its four neighbours minus its own
 * previous height, times a damping factor. That single line is what produces
 * real wave behaviour — rings that expand, pass through each other, reflect off
 * the edges and interfere — rather than a CSS circle scaling up, which reads as
 * a growing ring rather than as water.
 *
 * Three things keep it cheap enough to sit on a portfolio page:
 *
 *   1. The grid is a quarter of the viewport in each direction, so a 1280x900
 *      window simulates about 72k cells, not 1.15M. The canvas is then scaled
 *      back up by CSS and the browser's own smoothing hides the resolution.
 *   2. The loop only runs while there is energy in the field. Still water costs
 *      nothing: no rAF is scheduled at all until the next click.
 *   3. It paints mid-grey and blends with `overlay`, where mid-grey is exactly
 *      neutral. Flat water is therefore invisible rather than a grey veil, and
 *      the waves both lighten and darken what is underneath instead of only
 *      adding white.
 *
 * It lives inside .backdrop, behind everything, which also means the cards'
 * backdrop-filter samples it: ripples show THROUGH the glass, blurred by it.
 */

const SCALE = 4;        // viewport px per simulation cell
// 0.985, not 0.962. Waves have to outlive the gap between two clicks to meet
// at all, and at 3.8% loss a ring was gone in roughly a second. At 1.5% a drop
// stays on the water for about five seconds, long enough to run into the next
// one and into its own reflections.
const DAMPING = 0.985;
const DROP_RADIUS = 3;  // cells
// 300, not 420: the entry was hard enough that the splash saturated the
// render for several frames and read as a flash rather than as something
// entering water.
const DROP_FORCE = 300;
// The PEAK cell amplitude at which the water counts as still, not the total
// across the field. Summing was a bug: 72k cells each idling at a ten-thousandth
// still add up past any fixed total, so the loop never slept and the page kept
// a rAF running forever — the exact cost this is meant to avoid. A peak is
// independent of how many cells there are, so it behaves the same on a phone
// and on a 5K display.
const SLEEP_BELOW = 0.02;

export function Ripple() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    // Someone who has asked for less motion should not get a pond. No canvas
    // work, no listener, nothing scheduled.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let w = 0, h = 0, prev = new Float32Array(0), cur = new Float32Array(0);
    let image: ImageData | null = null;
    let raf = 0;

    const resize = () => {
      w = Math.max(2, Math.ceil(window.innerWidth / SCALE));
      h = Math.max(2, Math.ceil(window.innerHeight / SCALE));
      canvas.width = w;
      canvas.height = h;
      prev = new Float32Array(w * h);
      cur = new Float32Array(w * h);
      image = ctx.createImageData(w, h);
      // neutral grey everywhere, fully opaque: invisible under `overlay`
      const d = image.data;
      for (let i = 0; i < d.length; i += 4) { d[i] = d[i+1] = d[i+2] = 128; d[i+3] = 255; }
      ctx.putImageData(image, 0, 0);
    };

    const drop = (clientX: number, clientY: number) => {
      const cx = Math.round(clientX / SCALE);
      const cy = Math.round(clientY / SCALE);
      for (let y = -DROP_RADIUS; y <= DROP_RADIUS; y++) {
        for (let x = -DROP_RADIUS; x <= DROP_RADIUS; x++) {
          const d2 = x * x + y * y;
          if (d2 > DROP_RADIUS * DROP_RADIUS) continue;
          const px = cx + x, py = cy + y;
          if (px < 1 || py < 1 || px >= w - 1 || py >= h - 1) continue;
          // a rounded dent, deepest at the centre — a sphere entering water,
          // not a flat-bottomed cylinder
          const fall = 1 - Math.sqrt(d2) / (DROP_RADIUS + 1);
          prev[py * w + px] -= DROP_FORCE * fall * fall;
        }
      }
      if (!raf) raf = requestAnimationFrame(step);
    };

    const step = () => {
      let peak = 0;
      for (let y = 1; y < h - 1; y++) {
        const row = y * w;
        for (let x = 1; x < w - 1; x++) {
          const i = row + x;
          const next =
            (prev[i - 1] + prev[i + 1] + prev[i - w] + prev[i + w]) * 0.5 - cur[i];
          cur[i] = next * DAMPING;
          const amp = next < 0 ? -next : next;
          if (amp > peak) peak = amp;
        }
      }
      // Reflect off the edges. The interior loop skips the border, so leaving
      // it at zero pins the water down there — a fixed end, which bounces the
      // wave back inverted and weakly. Copying the neighbour in makes it a free
      // end: the wave reflects with its phase intact and full amplitude, so a
      // single drop near a corner comes back and interferes with itself.
      for (let x = 0; x < w; x++) {
        cur[x] = cur[w + x];
        cur[(h - 1) * w + x] = cur[(h - 2) * w + x];
      }
      for (let y = 0; y < h; y++) {
        cur[y * w] = cur[y * w + 1];
        cur[y * w + w - 1] = cur[y * w + w - 2];
      }

      // swap, so this frame's result becomes the next frame's history
      const t = prev; prev = cur; cur = t;

      const d = image!.data;
      for (let y = 1; y < h - 1; y++) {
        const row = y * w;
        for (let x = 1; x < w - 1; x++) {
          const i = row + x;
          // Light the surface by its slope, not its height: a wave is visible
          // because it tilts and catches light, which is also why the crest and
          // the trough of one ring read as a bright line beside a dark one.
          const slope = (prev[i - 1] - prev[i + 1]) + (prev[i - w] - prev[i + w]);
          // Soft knee rather than a hard clamp. Clamping made the splash hit
          // pure white and pure black for the first few frames — a flat disc
          // of blown-out pixels, which is what read as a flash. This curve is
          // essentially linear for ordinary ripples, so they are as visible as
          // before, but rolls off smoothly as the slope grows and can never
          // quite reach the ends of the range. One abs and one divide, so it
          // costs almost nothing across 70k cells a frame.
          const t = slope * 1.9;
          const v = 128 + (t / (1 + (t < 0 ? -t : t) / 118));
          const p = i * 4;
          d[p] = d[p + 1] = d[p + 2] = v;   // 10..246, never the extremes
        }
      }
      ctx.putImageData(image!, 0, 0);

      if (peak < SLEEP_BELOW) {
        // settle to perfectly flat, then stop scheduling frames entirely
        prev.fill(0); cur.fill(0);
        for (let i = 0; i < d.length; i += 4) { d[i] = d[i+1] = d[i+2] = 128; }
        ctx.putImageData(image!, 0, 0);
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(step);
    };

    const onPointerDown = (e: PointerEvent) => drop(e.clientX, e.clientY);

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', onPointerDown);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return <canvas ref={ref} className="ripple" aria-hidden="true" />;
}
