/**
 * Static product intro for /login and /signup. Server component (C-05).
 * Copy follows PRD Overview / §1 only — layout from uxkin notes (DS-16).
 */
export function AuthIntro() {
  return (
    <section className="flex flex-col gap-4 rounded-card bg-tertiary-container p-4 shadow-card">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold text-tertiary-on-container">PeerConnect</p>
        <h1 className="text-2xl font-semibold text-on-surface">
          Peer tutoring for college and university students
        </h1>
        <p className="text-base text-on-surface">
          Peer-to-peer academic help across any school — post what you need, match with a peer, and
          meet on video.
        </p>
      </div>

      <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm text-on-surface">
        <li>Post a help request</li>
        <li>A matching tutor claims it</li>
        <li>Chat and meet on a video call</li>
        <li>Rate each other</li>
      </ol>

      <p className="text-sm text-on-surface-variant">
        For students at any college or university, aged 18 or older. Eligibility is self-attested —
        confirmed by you at onboarding.
      </p>
      <p className="text-sm text-on-surface-variant">
        One account does both: seek help or offer to tutor, subject by subject.
      </p>
    </section>
  );
}
