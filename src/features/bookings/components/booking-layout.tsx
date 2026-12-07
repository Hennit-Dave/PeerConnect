import type { ReactNode, Ref } from 'react';

import { PageContainer } from '@/components/ui/page-container';
import { TextLink } from '@/components/ui/text-link';

type BookingLayoutProps = {
  title: string;
  /** Shows the top link back to the request. Panels with their own link leave it out. */
  backToRequestId?: string;
  backLabel?: string;
  headingRef?: Ref<HTMLHeadingElement>;
  children: ReactNode;
};

export function BookingLayout({
  title,
  backToRequestId,
  backLabel = 'Back to your request',
  headingRef,
  children,
}: BookingLayoutProps) {
  return (
    <PageContainer>
      <div className="flex flex-col gap-2">
        {backToRequestId ? (
          <TextLink
            href={`/requests/${backToRequestId}`}
            weight="normal"
            className="self-start text-sm"
          >
            {backLabel}
          </TextLink>
        ) : null}
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-semibold text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {title}
        </h1>
      </div>
      {children}
    </PageContainer>
  );
}
