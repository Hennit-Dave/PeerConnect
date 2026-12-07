'use client';

import { ErrorState } from '@/components/ui/error-state';
import { RequestTopic } from '@/features/requests/components/request-topic';
import { useRequestDetail } from '@/features/requests/hooks/use-request-detail';

type BookingRequestSummaryProps = {
  viewerId: string;
  requestId: string;
};

export function BookingRequestSummary({ viewerId, requestId }: BookingRequestSummaryProps) {
  const requestQuery = useRequestDetail(viewerId, requestId);

  if (requestQuery.isPending) {
    return (
      <p className="text-sm text-on-surface-variant" aria-busy="true">
        Loading the request…
      </p>
    );
  }
  if (requestQuery.isError) {
    return (
      <ErrorState
        message={requestQuery.error.message}
        onRetry={() => {
          void requestQuery.refetch();
        }}
      />
    );
  }
  if (!requestQuery.data) {
    return (
      <p className="text-sm text-on-surface-variant">The request details are not available.</p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <RequestTopic
        subjects={requestQuery.data.subjects}
        description={requestQuery.data.description}
      />
    </div>
  );
}
