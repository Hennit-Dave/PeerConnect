'use client';

import { hashKey, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useProfile } from '@/features/profile/hooks/use-profile';
import { profileKeys } from '@/features/profile/keys';

import { isServerAnswer, isSuspended } from '../suspension-signal';

/**
 * Watches for a suspension while the app is open (PRD §12, R-05). After every answer from the
 * database, for any screen, it reads the viewer's own profile row again: one row by primary key,
 * and never two at once. This is the only place that looks for a suspension.
 */
export function useIsSuspended(viewerId: string, wasAtLoad: boolean): boolean {
  const queryClient = useQueryClient();
  const ownProfile = useProfile(viewerId, viewerId);

  useEffect(() => {
    const queryKey = profileKeys.detail(viewerId, viewerId);
    const ownHash = hashKey(queryKey);

    function readOwnProfileAgain() {
      void queryClient.refetchQueries({ queryKey, exact: true }, { cancelRefetch: false });
    }

    const stopQueries = queryClient.getQueryCache().subscribe((event) => {
      // Its own answer must not ask again, or it would never stop.
      if (event.query.queryHash !== ownHash && isServerAnswer(event)) readOwnProfileAgain();
    });
    const stopMutations = queryClient.getMutationCache().subscribe((event) => {
      if (isServerAnswer(event)) readOwnProfileAgain();
    });

    return () => {
      stopQueries();
      stopMutations();
    };
  }, [queryClient, viewerId]);

  return isSuspended(ownProfile.data, wasAtLoad);
}
