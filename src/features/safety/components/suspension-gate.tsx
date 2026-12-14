'use client';

import type { ReactNode } from 'react';

import { useIsSuspended } from '../hooks/use-is-suspended';
import { SuspendedScreen } from './suspended-screen';

type SuspensionGateProps = {
  viewerId: string;
  /** What the server read for this page load. The browser's own reads take over from there. */
  wasSuspendedAtLoad: boolean;
  children: ReactNode;
};

/**
 * Swaps the whole signed-in app for the suspension notice. It is a notice, not the guard: the
 * database refuses every read and write of a suspended person (N-05).
 */
export function SuspensionGate({ viewerId, wasSuspendedAtLoad, children }: SuspensionGateProps) {
  const isSuspended = useIsSuspended(viewerId, wasSuspendedAtLoad);
  if (!isSuspended) return children;

  return (
    <main>
      <SuspendedScreen />
    </main>
  );
}
