'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { trimOnBlur } from '@/lib/text/trim-field';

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
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string;
    schoolName?: string;
    bio?: string;
  }>({});

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validateProfileForm({ fullName, schoolName, bio });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    try {
      await update.mutateAsync({ fullName, schoolName, bio });
      router.push(`/profile/${userId}`);
      router.refresh();
    } catch {
      // mutation error shown below
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-8 p-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-on-surface">Edit profile</h1>
        <Link
          className="inline-flex min-h-11 items-center text-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          href={`/profile/${userId}`}
        >
          Cancel
        </Link>
      </div>

      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        <Input
          label="Full name"
          name="fullName"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          onBlur={trimOnBlur(setFullName)}
          error={fieldErrors.fullName}
          required
        />
        <Input
          label="School or institution (optional)"
          name="schoolName"
          value={schoolName}
          onChange={(e) => setSchoolName(e.target.value)}
          onBlur={trimOnBlur(setSchoolName)}
          error={fieldErrors.schoolName}
        />
        <Textarea
          label={`Bio (optional, max ${BIO_MAX_LENGTH})`}
          name="bio"
          value={bio}
          maxLength={BIO_MAX_LENGTH}
          onChange={(e) => setBio(e.target.value)}
          onBlur={trimOnBlur(setBio)}
          error={fieldErrors.bio}
        />
        {update.error ? (
          <p className="text-sm text-error-on-container" role="alert">
            {update.error.message}
          </p>
        ) : null}
        <Button type="submit" isPending={update.isPending}>
          Save profile
        </Button>
      </form>

      <SubjectEditor userId={userId} role="tutor" title="Subjects you tutor" />
      <SubjectEditor userId={userId} role="seeking" title="Subjects you seek help in" />
    </div>
  );
}

export function ProfileEditForm({ userId }: ProfileEditFormProps) {
  const profile = useProfile(userId, userId);

  if (profile.isPending) {
    return <p className="p-4 text-on-surface-variant">Loading profile…</p>;
  }

  if (profile.isError) {
    return (
      <div className="p-4">
        <ErrorState message={profile.error.message} onRetry={() => void profile.refetch()} />
      </div>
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
