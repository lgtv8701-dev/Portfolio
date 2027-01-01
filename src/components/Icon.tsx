import type { IconId } from './IconSprite';
import { iconLabels } from '../data/iconLabels';

/** Marks that ship as pure black and would vanish on a dark tile. */
const NEEDS_INVERT = new Set<IconId>(['copilot', 'github', 'apple']);

type Props = { id: IconId; title?: string; className?: string };

export function Icon({ id, title, className }: Props) {
  const cls = [NEEDS_INVERT.has(id) ? 'inv' : '', className].filter(Boolean).join(' ');
  return (
    <svg className={cls || undefined} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      {/* The sprite is a separate, cacheable file rather than inlined markup
          in the bundle. Same origin, so no CORS; the fills are baked into the
          symbols, and the invert for black marks applies to this host <svg>,
          which does carry into the referenced content. */}
      <use href={`/sprite.svg#i-${id}`} />
    </svg>
  );
}

type TileProps = { id: IconId; label?: string; small?: boolean };

/** A brand mark in the standard container. Uniform tiles are what keep logos from reading as clip-art. */
export function IconTile({ id, label, small }: TileProps) {
  // Fall back to the brand's real name, never the raw id — a tooltip
  // reading "azure" instead of "Azure DevOps" is worse than none.
  return (
    <span className={small ? 'tile sm' : 'tile'} title={label ?? iconLabels[id]}>
      <Icon id={id} title={label ?? iconLabels[id]} />
    </span>
  );
}
