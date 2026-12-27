/**
 * Frosted glass only reads if there is something behind it worth seeing.
 * Four drifting blobs give colour, the mesh gives the blur hard edges to
 * smear, and the grain stops the gradients banding.
 *
 * Everything lives inside one fixed, clipped wrapper. The blobs are far wider
 * than the viewport, and clipping them here is what lets `body` keep its normal
 * overflow — `overflow-x: hidden` on body turns it into a scroll container in
 * WebKit, which leaves window.scrollY pinned at 0.
 */
export function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <div className="wash" />
      <div className="mesh" />
      <div className="blob b1" />
      <div className="blob b2" />
      <div className="blob b3" />
      <div className="blob b4" />
      <div className="grain" />
    </div>
  );
}
