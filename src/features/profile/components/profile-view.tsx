'use client';

import Link from 'next/link';

import { Avatar } from '@/components/ui/avatar';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { PageContainer } from '@/components/ui/page-container';
import { TextLink } from '@/components/ui/text-link';
import { useSignOut } from '@/features/auth/hooks/use-sign-out';

import { displayName } from '../display-name';
import { useProfile } from '../hooks/use-profile';
import { useUserSubjects } from '../hooks/use-user-subjects';
import { toSubjectItems } from '../subjects';

import { ProfileSubjectsCard } from './profile-subjects-card';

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
    return (
      <PageContainer>
        <p role="status" className="text-sm text-on-surface-variant">
          Loading profile…
        </p>
      </PageContainer>
    );
  }

  if (profile.isError) {
    return (
      <PageContainer>
        <ErrorState message={profile.error.message} onRetry={() => void profile.refetch()} />
      </PageContainer>
    );
  }

  if (!profile.data) {
    return (
      <PageContainer>
        <EmptyState message="This profile is not available." />
      </PageContainer>
    );
  }

  const tutorSubjects = toSubjectItems(subjects.data, 'tutor');
  const seekingSubjects = toSubjectItems(subjects.data, 'seeking');
  const hasName = Boolean(profile.data.full_name?.trim());
  const ratingCount = profile.data.rating_count;

  return (
    <PageContainer>
      <header className="flex flex-col gap-4 rounded-card border border-outline-variant bg-surface-container-lowest p-6 shadow-card sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <Avatar name={profile.data.full_name} />
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold text-on-surface">
              {displayName(profile.data.full_name)}
            </h1>
            {isOwn && !hasName ? (
              <TextLink href="/profile/edit" className="self-start text-sm">
                Add your name
              </TextLink>
            ) : null}
            {profile.data.school_name ? (
              <p className="text-sm text-on-surface-variant">{profile.data.school_name}</p>
            ) : null}
            {profile.data.avg_rating == null ? (
              <p className="mt-1 text-sm text-on-surface-variant">No ratings yet</p>
            ) : (
              <dl className="mt-1 flex items-center gap-3 text-sm">
                <div className="flex items-center gap-1 font-semibold text-on-surface">
                  <dt className="sr-only">Average rating</dt>
                  <svg
                    className="size-4 text-warning"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.966a1 1 0 0 0 .95.69h4.17c.969 0 1.371 1.24.588 1.81l-3.374 2.452a1 1 0 0 0-.364 1.118l1.286 3.966c.3.921-.755 1.688-1.54 1.118l-3.374-2.452a1 1 0 0 0-1.176 0l-3.374 2.452c-.784.57-1.838-.197-1.539-1.118l1.286-3.966a1 1 0 0 0-.364-1.118L2.055 9.393c-.783-.57-.38-1.81.588-1.81h4.17a1 1 0 0 0 .95-.69l1.286-3.966Z" />
                  </svg>
                  <dd>{profile.data.avg_rating}</dd>
                </div>
                <div className="text-on-surface-variant">
                  <dt className="sr-only">Number of ratings</dt>
                  <dd>
                    {ratingCount} {ratingCount === 1 ? 'rating' : 'ratings'}
                  </dd>
                </div>
              </dl>
            )}
          </div>
        </div>

        {isOwn ? (
          <div className="flex flex-col items-end gap-1 sm:shrink-0">
            <Link
              href="/profile/edit"
              className="inline-flex min-h-11 items-center justify-center rounded-button bg-secondary px-4 text-sm font-semibold text-secondary-on transition-all duration-instant hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Edit profile
            </Link>
            <button
              type="button"
              disabled={signOut.isPending}
              aria-busy={signOut.isPending}
              onClick={() => signOut.mutate()}
              className="inline-flex min-h-11 items-center justify-end px-2 text-sm text-on-surface-variant underline hover:text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              Sign out
            </button>
          </div>
        ) : null}
      </header>

      {profile.data.bio ? (
        <section className="flex flex-col gap-2 rounded-card border border-outline-variant bg-surface-container-lowest p-6 shadow-card">
          <h2 className="text-lg font-semibold text-on-surface">About</h2>
          <p className="whitespace-pre-wrap text-on-surface">{profile.data.bio}</p>
        </section>
      ) : isOwn ? (
        <section className="flex flex-col items-start gap-2 rounded-card border border-dashed border-outline bg-surface-container-lowest p-6">
          <h2 className="text-lg font-semibold text-on-surface">About</h2>
          <p className="text-sm text-on-surface-variant">
            Tell peers what you study and how you like to work.
          </p>
          <TextLink href="/profile/edit" className="text-sm">
            Add a bio
          </TextLink>
        </section>
      ) : null}

      <ProfileSubjectsCard
        tutorSubjects={tutorSubjects}
        seekingSubjects={seekingSubjects}
        isOwn={isOwn}
        errorMessage={subjects.isError ? subjects.error.message : undefined}
        onRetry={() => void subjects.refetch()}
      />

      <footer>
        <TextLink href="/guidelines" weight="normal" className="text-sm">
          Guidelines &amp; Policy
        </TextLink>
      </footer>
    </PageContainer>
  );
}
