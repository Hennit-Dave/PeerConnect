'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';

type ProvidersProps = {
  children: ReactNode;
};

async function unregisterDevServiceWorkers() {
  if (process.env.NODE_ENV !== 'development') return;
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.all(registrations.map((registration) => registration.unregister()));
}

export function Providers({ children }: ProvidersProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
          },
        },
      }),
  );

  useEffect(() => {
    void unregisterDevServiceWorkers();
  }, []);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
