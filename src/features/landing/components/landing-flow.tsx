const STEPS = [
  {
    title: 'Post a help request',
    body: 'Name the subject and what you need help with.',
  },
  {
    title: 'A matching tutor claims it',
    body: 'Peers who offer that subject can claim your open request.',
  },
  {
    title: 'Chat and meet on a video call',
    body: 'Coordinate in chat, then meet on an embedded video call.',
  },
  {
    title: 'Rate each other',
    body: 'After the session, both sides leave a rating.',
  },
] as const;

export function LandingFlow() {
  return (
    <section id="how-it-works" className="scroll-mt-16 bg-surface-container-low px-4 py-16">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-semibold text-on-surface md:text-3xl">How it works</h2>
          <p className="mt-2 text-base text-on-surface-variant">
            The flow is fixed from help request to rating — peer to peer.
          </p>
        </div>
        <ol className="landing-reveal-group grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="landing-reveal group relative rounded-card border border-outline-variant bg-surface-container-lowest p-4 transition-transform duration-short ease-standard motion-safe:hover:-translate-y-1"
            >
              {/* Hover ring: opacity only. The lift uses `translate`, which the reveal's
                  `transform` keyframes do not override. Not interactive, so no focus stop. */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-card border border-primary/40 opacity-0 transition-opacity duration-short ease-standard group-hover:opacity-100"
              />
              <p className="text-sm font-semibold text-primary">Step {index + 1}</p>
              <h3 className="mt-2 text-lg font-semibold text-on-surface">{step.title}</h3>
              <p className="mt-2 text-sm text-on-surface-variant">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
