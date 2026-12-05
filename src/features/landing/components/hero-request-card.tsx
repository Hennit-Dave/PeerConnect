/**
 * Decorative product-style card. Facts also appear in real page copy.
 */
export function HeroRequestCard() {
  return (
    <div
      aria-hidden="true"
      className="relative w-full max-w-md rounded-card border border-outline-variant bg-surface-container-lowest p-4 shadow-card"
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
        Help request
      </p>
      <p className="mt-2 text-lg font-semibold text-on-surface">Calculus I — limits</p>
      <p className="mt-1 text-sm text-on-surface-variant">
        Looking for a peer who can walk through practice problems this week.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <span className="rounded-full border border-outline-variant px-3 py-1 text-xs font-semibold text-on-surface">
          Seeking
        </span>
        <span className="rounded-full border border-outline-variant px-3 py-1 text-xs font-semibold text-on-surface">
          Open
        </span>
      </div>
      <div className="mt-4 rounded-button bg-success-container px-3 py-2 text-sm font-semibold text-success-on-container">
        A matching tutor claimed it
      </div>
    </div>
  );
}
