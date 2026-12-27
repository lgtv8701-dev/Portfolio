import type { IconId } from './IconSprite';
import { IconTile } from './Icon';

/**
 * Two identical tracks, each translating by its own width plus the gap, so the
 * loop is seamless. The wrapper needs min-width:0 (see app.css) or the wide
 * track forces horizontal overflow on the page.
 */
export function Marquee({ icons, label }: { icons: IconId[]; label: string }) {
  const track = (hidden?: boolean) => (
    <span className="track" aria-hidden={hidden || undefined}>
      {icons.map(id => (
        <IconTile key={id} id={id} />
      ))}
    </span>
  );

  return (
    <div className="marq">
      <span className="lbl">{label}</span>
      <span className="run">
        {track()}
        {track(true)}
      </span>
    </div>
  );
}
