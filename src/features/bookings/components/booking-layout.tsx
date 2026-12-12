import type { ReactNode, Ref } from 'react';
import ArrowLeft from 'lucide-react/icons/arrow-left';

import { PageContainer } from '@/components/ui/page-container';
import { TextLink } from '@/components/ui/text-link';

type BookingLayoutProps = {
  title: string;
  /** Shows the top link back to the request. Panels with their own link leave it out. */
  backToRequestId?: string;
  backLabel?: string;
  headingRef?: Ref<HTMLHeadingElement>;
  /** Adds the link back to `/bookings` (R-11). */
  hasSessionsLink?: boolean;
  /** Gives the content the window's width, with the link and title on one row from `md`. */
  isWide?: boolean;
  children: ReactNode;
};

export function BookingLayout({
  title,
  backToRequestId,
  backLabel = 'Back to your request',
  headingRef,
  hasSessionsLink = false,
  isWide = false,
  children,
}: BookingLayoutProps) {
  return (
    <PageContainer isWide={isWide}>
      <div
        className={`flex flex-col gap-2 ${isWide ? 'md:flex-row md:items-center md:gap-4' : ''}`}
      >
        {backToRequestId || hasSessionsLink ? (
          <div className="flex flex-wrap items-center gap-x-4">
            {hasSessionsLink ? (
              <TextLink href="/bookings" weight="normal" className="gap-1 text-sm">
                <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
                All sessions
              </TextLink>
            ) : null}
            {backToRequestId ? (
              <TextLink href={`/requests/${backToRequestId}`} weight="normal" className="text-sm">
                {backLabel}
              </TextLink>
            ) : null}
          </div>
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
