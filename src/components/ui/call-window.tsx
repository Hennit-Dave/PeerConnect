import { CallTile } from './call-tile';

/**
 * Decorative video-call window drawn inside a 360-unit-wide SVG viewBox: two peers in
 * tiles, a link node between them and a control bar. Shared by the landing hero and the
 * auth screens. Render it inside an `aria-hidden` svg.
 */
export function CallWindow() {
  return (
    <g>
      <rect
        x="24"
        y="24"
        width="312"
        height="188"
        rx="20"
        className="fill-surface-container-lowest stroke-outline-variant"
        strokeWidth="2"
      />
      <path d="M168 88h24" className="stroke-outline-variant" strokeWidth="3" fill="none" />
      <circle cx="180" cy="88" r="4" className="fill-primary" />
      <CallTile x={40} y={40} tone="indigo" />
      <CallTile x={192} y={40} tone="coral" />
      <rect x="132" y="172" width="96" height="28" rx="14" className="fill-surface-container" />
      <circle cx="156" cy="186" r="8" className="fill-surface-container-highest" />
      <circle cx="180" cy="186" r="8" className="fill-surface-container-highest" />
      <circle cx="204" cy="186" r="8" className="fill-error" />
    </g>
  );
}
