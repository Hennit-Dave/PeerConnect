import { trimField } from '@/lib/text/trim-field';

import { REPORT_REASON_MAX_LENGTH } from './constants';

export type ReportReasonResult = { ok: true; value: string } | { ok: false; error: string };

/** The reason is required. The database checks it again (SEC-12). */
export function parseReportReason(reason: string): ReportReasonResult {
  const trimmed = trimField(reason);
  if (!trimmed) return { ok: false, error: 'Write what happened.' };
  if (trimmed.length > REPORT_REASON_MAX_LENGTH) {
    return { ok: false, error: 'Reasons must be 1,000 characters or fewer.' };
  }
  return { ok: true, value: trimmed };
}
