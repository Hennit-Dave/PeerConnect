import { BlockControl } from './block-control';
import { ReportControl } from './report-control';

type PersonSafetyActionsProps = {
  viewerId: string;
  /** The other person. Never the viewer: nobody reports or blocks themselves. */
  person: { id: string; name: string };
  /** The session the viewer is looking at, sent along with a report from there. */
  bookingId?: string;
};

/** Report and Block, side by side (PRD §12). Messages below take the full width. */
export function PersonSafetyActions({ viewerId, person, bookingId }: PersonSafetyActionsProps) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <ReportControl person={person} bookingId={bookingId ?? null} />
      <BlockControl viewerId={viewerId} person={person} />
    </div>
  );
}
