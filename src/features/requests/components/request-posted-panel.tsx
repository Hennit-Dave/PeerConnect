import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { PageContainer } from '@/components/ui/page-container';

type RequestPostedPanelProps = {
  requestId: string;
  onPostAnother: () => void;
};

export function RequestPostedPanel({ requestId, onPostAnother }: RequestPostedPanelProps) {
  return (
    <PageContainer>
      <section className="flex flex-col gap-4 rounded-card border border-outline-variant bg-surface-container-lowest p-6 shadow-card">
        <h1 className="text-2xl font-semibold text-on-surface">Request posted</h1>
        <p className="text-on-surface">
          Request posted. Matching tutors have been notified. It stays open for 7 days.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/requests/${requestId}`}
            className="inline-flex min-h-11 items-center justify-center rounded-button bg-tertiary px-4 text-sm font-semibold text-tertiary-on hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            View your request
          </Link>
          <Button type="button" variant="secondary" onClick={onPostAnother}>
            Post another
          </Button>
          <Link
            href="/requests"
            className="inline-flex min-h-11 items-center justify-center rounded-button border border-outline bg-surface-container-lowest px-4 text-sm font-semibold text-on-surface hover:bg-surface-container-high focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            See open requests
          </Link>
        </div>
      </section>
    </PageContainer>
  );
}
