// PRD §12, R-13, N-19. Tells the developer in Slack that a report came in. Ids only (SEC-07).
// Called only by the database trigger on reports, through invoke_edge_function. The report is
// already saved, so nothing here retries or writes to the database.
import { requireEnv, safeEqual } from '../_shared/guard.ts';

export type Deps = { fetch: typeof fetch; timeoutMs?: number };

type ReportIds = {
  reportId: string;
  reporterId: string;
  reportedUserId: string;
  bookingId: string | null;
};

const TIMEOUT_MS = 10_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BODY_KEYS = ['booking_id', 'report_id', 'reported_user_id', 'reporter_id'];

const isUuid = (value: unknown): value is string => typeof value === 'string' && UUID.test(value);

/** Exactly the four ids. Any other field is refused, so a reason can never slip through. */
function readReportIds(body: unknown): ReportIds | null {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return null;
  if (Object.keys(body).sort().join() !== BODY_KEYS.join()) return null;

  const { report_id, reporter_id, reported_user_id, booking_id } = body as Record<string, unknown>;
  if (!isUuid(report_id) || !isUuid(reporter_id) || !isUuid(reported_user_id)) return null;
  if (booking_id !== null && !isUuid(booking_id)) return null;

  return {
    reportId: report_id,
    reporterId: reporter_id,
    reportedUserId: reported_user_id,
    bookingId: booking_id,
  };
}

function alertText({ reportId, reporterId, reportedUserId, bookingId }: ReportIds): string {
  return [
    'New PeerConnect report',
    `Report: ${reportId}`,
    `Reporter: ${reporterId}`,
    `Reported user: ${reportedUserId}`,
    `Booking: ${bookingId ?? 'none'}`,
  ].join('\n');
}

const fail = (code: number, text: string) => new Response(text, { status: code });

export function createHandler({
  fetch: fetchFn,
  timeoutMs = TIMEOUT_MS,
}: Deps): (req: Request) => Promise<Response> {
  return async (req) => {
    try {
      const sent = req.headers.get('x-cron-secret') ?? '';
      if (!safeEqual(sent, requireEnv('CRON_SECRET'))) return fail(403, 'forbidden');
      if (req.method !== 'POST') return fail(405, 'method not allowed');

      const ids = readReportIds(await req.json().catch(() => null));
      if (ids === null) return fail(400, 'bad request');

      let webhookUrl;
      try {
        webhookUrl = requireEnv('REPORT_SLACK_WEBHOOK_URL');
      } catch {
        console.error('notify_report_not_configured', ids.reportId);
        return fail(500, 'error');
      }

      // The URL is itself a secret, and a thrown error or Slack's answer may quote it. Neither
      // is read, logged or returned.
      try {
        const response = await fetchFn(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: alertText(ids) }),
          redirect: 'error',
          signal: AbortSignal.timeout(timeoutMs),
        });
        await response.body?.cancel();
        if (!response.ok) throw new Error('slack_refused');
      } catch {
        console.warn('notify_report_slack_failed', ids.reportId);
        return fail(502, 'error');
      }

      console.info('notify_report_sent', ids.reportId);
      return Response.json({ status: 'sent' });
    } catch {
      return fail(500, 'error');
    }
  };
}
