import { useEffect } from 'react';

/**
 * Makes every glass card react to the cursor.
 *
 * One delegated listener rather than a handler per component: on move it writes
 * the pointer's position as --mx/--my (a specular glow that follows the cursor)
 * and a small rotation as --rx3/--ry3. CSS does the rest, so no component needs
 * to know about it.
 *
 * Two targets, not one. The card owns the tilt; an icon tile inside it owns only
 * its own glow. Resolving a single innermost match meant that crossing a tile
 * read as "different card", which cleared the parent's tilt and snapped it flat
 * — the card lurched every time the cursor passed over an icon. Tiles never
 * tilted anyway; nothing in .tile reads --rx3/--ry3.
 *
 * Rects are cached per element. Reading getBoundingClientRect() on every
 * pointermove forces the browser to flush layout it has just invalidated with
 * the previous move's write — thrash that Lighthouse reports as "forced
 * reflow". Geometry only changes when the pointer moves to another element, or
 * when the page scrolls or resizes.
 */
const CARD = '.mat, .fnode, .wcard';
const GLOW_ONLY = '.tile';
// 1.5, not 3.5: at three and a half degrees the card visibly turns, which
// reads as a solid panel pivoting. Glass should feel like light moving across
// a surface, so the cursor glow now does most of the work and the rotation is
// only enough to suggest the surface is not flat.
const MAX_TILT = 1.5;

export function useCardCursor() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let card: HTMLElement | null = null;
    let tile: HTMLElement | null = null;
    let cardRect: DOMRect | null = null;
    let tileRect: DOMRect | null = null;

    const clearGlow = (el: HTMLElement | null) => {
      if (!el) return;
      el.style.removeProperty('--mx');
      el.style.removeProperty('--my');
    };
    const clearCard = (el: HTMLElement | null) => {
      if (!el) return;
      clearGlow(el);
      el.style.removeProperty('--rx3');
      el.style.removeProperty('--ry3');
    };

    const place = (el: HTMLElement, r: DOMRect, e: PointerEvent) => {
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      return { px, py };
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const from = e.target as Element | null;
      const nextCard = (from?.closest?.(CARD) ?? null) as HTMLElement | null;
      const nextTile = (from?.closest?.(GLOW_ONLY) ?? null) as HTMLElement | null;

      if (nextCard !== card) { clearCard(card); card = nextCard; cardRect = null; }
      if (nextTile !== tile) { clearGlow(tile); tile = nextTile; tileRect = null; }

      if (card) {
        if (!cardRect) cardRect = card.getBoundingClientRect();
        const { px, py } = place(card, cardRect, e);
        // rotate away from the cursor, so the near edge lifts toward it
        card.style.setProperty('--rx3', `${((px - 0.5) * MAX_TILT * 2).toFixed(2)}deg`);
        card.style.setProperty('--ry3', `${((0.5 - py) * MAX_TILT * 2).toFixed(2)}deg`);
      }
      if (tile) {
        if (!tileRect) tileRect = tile.getBoundingClientRect();
        place(tile, tileRect, e);
      }
    };

    const onLeave = () => {
      clearCard(card); clearGlow(tile);
      card = tile = null;
      cardRect = tileRect = null;
    };

    // the cached rects are viewport-relative, so scrolling invalidates them
    const stale = () => { cardRect = null; tileRect = null; };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    window.addEventListener('scroll', stale, { passive: true });
    window.addEventListener('resize', stale);

    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
      window.removeEventListener('scroll', stale);
      window.removeEventListener('resize', stale);
      clearCard(card); clearGlow(tile);
    };
  }, []);
}
