'use client';

import Link from 'next/link';

import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { useSignOut } from '@/features/auth/hooks/use-sign-out';

import { useProfile } from '../hooks/use-profile';
import { useUserSubjects } from '../hooks/use-user-subjects';

import { SubjectTag } from './subject-tag';

type ProfileViewProps = {
  viewerId: string;
  userId: string;
};

export function ProfileView({ viewerId, userId }: ProfileViewProps) {
  const profile = useProfile(viewerId, userId);
  const subjects = useUserSubjects(viewerId, userId);
  const signOut = useSignOut();
  const isOwn = viewerId === userId;

  if (profile.isPending || subjects.isPending) {
    return <p className="p-4 text-on-surface-variant">Loading profile…</p>;
  }

  if (profile.isError) {
    return (
      <div className="p-4">
        <ErrorState message={profile.error.message} onRetry={() => void profile.refetch()} />
      </div>
    );
  }

  if (!profile.data) {
    return (
      <div className="p-4">
        <EmptyState message="This profile is not available." />
      </div>
    );
  }

  const tutorSubjects =
    subjects.data
      ?.filter((row) => row.role === 'tutor')
      .map((row) => {
        const subject = Array.isArray(row.subjects) ? row.subjects[0] : row.subjects;
        return { id: row.id, name: subject?.name ?? 'Subject' };
      }) ?? [];

  const seekingSubjects =
    subjects.data
      ?.filter((row) => row.role === 'seeking')
      .map((row) => {
        const subject = Array.isArray(row.subjects) ? row.subjects[0] : row.subjects;
        return { id: row.id, name: subject?.name ?? 'Subject' };
      }) ?? [];

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-4">
      <header className="flex items-start gap-4">
        <Avatar name={profile.data.full_name} />
        <div className="flex flex-1 flex-col gap-1">
          <h1 className="text-2xl font-semibold text-on-surface">
            {profile.data.full_name ?? 'Unnamed student'}
          </h1>
          {profile.data.school_name ? (
            <p className="text-on-surface-variant">{profile.data.school_name}</p>
          ) : null}
          <p className="text-sm text-on-surface-variant">
            Rating{' '}
            {profile.data.avg_rating == null
              ? 'No ratings yet'
              : `${profile.data.avg_rating} (${profile.data.rating_count})`}
          </p>
        </div>
        {isOwn ? (
          <div className="flex flex-col gap-2">
            <Link
              href="/profile/edit"
              className="inline-flex min-h-11 items-center justify-center rounded-button bg-secondary px-4 font-semibold text-secondary-on focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Edit profile
            </Link>
            <Button
              type="button"
              variant="ghost"
              isPending={signOut.isPending}
              onClick={() => void signOut.mutateAsync()}
            >
              Sign out
            </Button>
          </div>
        ) : null}
      </header>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-on-surface">Bio</h2>
        {profile.data.bio ? (
          <p className="whitespace-pre-wrap text-on-surface">{profile.data.bio}</p>
        ) : (
          <EmptyState message="No bio yet." />
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-on-surface">Tutoring</h2>
        {subjects.isError ? (
          <ErrorState message={subjects.error.message} onRetry={() => void subjects.refetch()} />
        ) : tutorSubjects.length === 0 ? (
          <EmptyState message="No tutor subjects yet." />
        ) : (
          <ul className="flex flex-wrap gap-2">
            {tutorSubjects.map((item) => (
              <li key={item.id}>
                <SubjectTag name={item.name} role="tutor" />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-on-surface">Seeking help</h2>
        {subjects.isError ? null : seekingSubjects.length === 0 ? (
          <EmptyState message="No seeking subjects yet." />
        ) : (
          <ul className="flex flex-wrap gap-2">
            {seekingSubjects.map((item) => (
              <li key={item.id}>
                <SubjectTag name={item.name} role="seeking" />
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-sm text-on-surface-variant">
        <Link className="text-primary underline" href="/guidelines">
          Guidelines &amp; Policy
        </Link>
      </p>
    </div>
  );
}
