'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { PageContainer } from '@/components/ui/page-container';
import { TextLink } from '@/components/ui/text-link';
import { Textarea } from '@/components/ui/textarea';
import { trimField, trimOnBlur } from '@/lib/text/trim-field';

import { BIO_MAX_LENGTH } from '../constants';
import { useProfile } from '../hooks/use-profile';
import { useUpdateProfile } from '../hooks/use-update-profile';
import { validateProfileForm } from '../schemas';

import { SubjectEditor } from './subject-editor';

type ProfileEditFormProps = {
  userId: string;
};

type ProfileEditFieldsProps = {
  userId: string;
  initialFullName: string;
  initialSchoolName: string;
  initialBio: string;
};

function ProfileEditFields({
  userId,
  initialFullName,
  initialSchoolName,
  initialBio,
}: ProfileEditFieldsProps) {
  const router = useRouter();
  const update = useUpdateProfile(userId);

  const [fullName, setFullName] = useState(initialFullName);
  const [schoolName, setSchoolName] = useState(initialSchoolName);
  const [bio, setBio] = useState(initialBio);
  const [hasBlurredName, setHasBlurredName] = useState(false);

  const isDirty =
    trimField(fullName) !== trimField(initialFullName) ||
    trimField(schoolName) !== trimField(initialSchoolName) ||
    trimField(bio) !== trimField(initialBio);
  const errors = validateProfileForm({ fullName, schoolName, bio });
  const canSave = isDirty && Object.keys(errors).length === 0;

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave) return;

    update.mutate(
      { fullName, schoolName, bio },
      {
        onSuccess: () => {
          router.push(`/profile/${userId}`);
          router.refresh();
        },
      },
    );
  }

  return (
    <PageContainer>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-on-surface">Edit profile</h1>
        <TextLink href={`/profile/${userId}`} weight="normal">
          Cancel
        </TextLink>
      </div>

      <section className="flex flex-col gap-4 rounded-card border border-outline-variant bg-surface-container-lowest p-6 shadow-card">
        <h2 className="text-lg font-semibold text-on-surface">About you</h2>
        <form method="post" className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
          <Input
            label="Full name"
            name="fullName"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            onBlur={(e) => {
              setHasBlurredName(true);
              trimOnBlur(setFullName)(e);
            }}
            error={hasBlurredName ? errors.fullName : undefined}
            required
          />
          <div className="flex flex-col gap-1">
            <Input
              label="School or institution (optional)"
              name="schoolName"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              onBlur={trimOnBlur(setSchoolName)}
              aria-describedby="school-hint"
              error={errors.schoolName}
            />
            <p id="school-hint" className="text-xs text-on-surface-variant">
              Self-reported. PeerConnect does not check school emails.
            </p>
          </div>
          <div className="flex flex-col gap-1">
            <Textarea
              label="Bio (optional)"
              name="bio"
              value={bio}
              maxLength={BIO_MAX_LENGTH}
              onChange={(e) => setBio(e.target.value)}
              onBlur={trimOnBlur(setBio)}
              aria-describedby="bio-count"
              error={errors.bio}
            />
            <p id="bio-count" className="text-right text-xs text-on-surface-variant">
              {bio.length} / {BIO_MAX_LENGTH}
            </p>
          </div>
          {update.error ? (
            <p className="text-sm text-error-on-container" role="alert">
              {update.error.message}
            </p>
          ) : null}
          <Button type="submit" isPending={update.isPending} disabled={!canSave}>
            Save profile
          </Button>
        </form>
      </section>

      <SubjectEditor userId={userId} role="tutor" title="Subjects you tutor" />
      <SubjectEditor userId={userId} role="seeking" title="Subjects you seek help in" />
    </PageContainer>
  );
}

export function ProfileEditForm({ userId }: ProfileEditFormProps) {
  const profile = useProfile(userId, userId);

  if (profile.isPending) {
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

  return (
    <ProfileEditFields
      userId={userId}
      initialFullName={profile.data?.full_name ?? ''}
      initialSchoolName={profile.data?.school_name ?? ''}
      initialBio={profile.data?.bio ?? ''}
    />
  );
}
