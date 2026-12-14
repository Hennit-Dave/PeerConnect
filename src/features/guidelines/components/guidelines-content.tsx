import Link from 'next/link';

import { TextLink } from '@/components/ui/text-link';
import { createClient } from '@/lib/supabase/server';

export async function GuidelinesContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-4">
      {/* Stopgap until the shared app shell arrives in Phase 2. */}
      <TextLink href="/" weight="normal" className="self-start text-sm">
        Back
      </TextLink>
      <h1 className="text-2xl font-semibold text-on-surface">Guidelines &amp; Policy</h1>
      <p className="text-sm text-on-surface-variant">
        Capstone-level simplification. This page is not legal advice.
      </p>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-on-surface">Expected conduct</h2>
        <p className="text-on-surface">
          Treat every peer with respect. Stay focused on academic help. Do not harass, threaten, or
          share another person&apos;s personal information. Sessions are between students — keep
          them appropriate and on topic.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-on-surface">Reporting and blocking</h2>
        <p className="text-on-surface">
          You can report or block another user from their profile, or from a session you have with
          them. A report notifies the developer for manual review. A block stops matching, browsing
          and new chat messages between you and that person, and you can undo it on their profile.
          Reporting does not guarantee immediate action. Blocking does not cancel a session or erase
          past messages you already shared.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-on-surface">Eligibility</h2>
        <p className="text-on-surface">
          PeerConnect is for college and university students aged 18 or older. Eligibility is
          self-attested when you first sign in. It is confirmed by you, not verified by PeerConnect.
          There is no school email check and no institutional roster.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-on-surface">Data we collect</h2>
        <p className="text-on-surface">
          We store account authentication data (email via Supabase Auth), your profile fields (name,
          optional school name, bio), subject tags, help requests, bookings, chat messages, ratings,
          reports, blocks, and in-app notifications. Session times are stored in UTC. We do not sell
          your data. We do not use ads, analytics trackers, or session recording. Video calls run
          through Digital Samba for the scheduled session only.
        </p>
        <p className="text-on-surface">
          We also store your time zone, from your browser or from the hours you save. It is shown
          only to the other person in a booking, so each of you can read the session time in your
          own clock.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-on-surface">How we use your data</h2>
        <p className="text-on-surface">
          We use your sign-in data to let you log in. Your profile and subject tags let tutors and
          students find each other. Requests, bookings, chat and video calls run your tutoring
          sessions. Ratings, reports and blocks help keep sessions respectful. In-app notifications
          tell you what happened.
        </p>
        <p className="text-on-surface">
          Chat messages and your video call link are visible only to the two people in a booking.
          Individual ratings are visible only to the two people in a booking; other students see
          only your average rating and rating count. We do not sell your data and we do not share it
          with anyone for their own use. The services that run PeerConnect process it on our behalf:
          Supabase for the database and sign-in, Digital Samba for video calls, Vercel for hosting,
          and Slack to alert the developer about a report. Slack receives only ids, never names or
          what the report says.
        </p>
      </section>

      {!user ? (
        <p className="text-sm text-on-surface-variant">
          <Link
            className="inline-flex min-h-11 items-center text-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            href="/login"
          >
            Back to sign in
          </Link>
        </p>
      ) : null}
    </main>
  );
}
