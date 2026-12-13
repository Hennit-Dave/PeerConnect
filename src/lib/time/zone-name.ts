/**
 * A time zone in plain words ("Pacific Time"), never the raw IANA id ("America/Los_Angeles").
 * The names come from the browser Intl API, so there is no zone table to keep (B-07).
 */

type ZoneNameStyle = 'longGeneric' | 'long';

/** "GMT+03:00" or "GMT" is an offset, not a name, so the next style is tried. */
const OFFSET_NAME = /^(GMT|UTC)([+\-−]|$)/;

function zoneNamePart(
  timeZone: string,
  style: ZoneNameStyle,
  at: Date,
  locale?: string,
): string | null {
  try {
    const part = new Intl.DateTimeFormat(locale, { timeZone, timeZoneName: style })
      .formatToParts(at)
      .find((piece) => piece.type === 'timeZoneName');
    return part?.value ?? null;
  } catch {
    // An engine without `longGeneric`, or a zone id Intl does not know.
    return null;
  }
}

/**
 * "Pacific Time" for `America/Los_Angeles`. Tries the generic name first, which does not change
 * with daylight saving, then the specific one ("Coordinated Universal Time" for UTC). `atUtc`
 * picks the moment a specific name describes, for example a session's start.
 */
export function formatTimeZoneName(timeZone: string, locale?: string, atUtc?: string): string {
  const at = atUtc ? new Date(atUtc) : new Date();
  if (Number.isNaN(at.getTime())) return timeZone;

  const generic = zoneNamePart(timeZone, 'longGeneric', at, locale);
  if (generic && !OFFSET_NAME.test(generic)) return generic;

  return zoneNamePart(timeZone, 'long', at, locale) ?? generic ?? timeZone;
}

/**
 * Two zones named side by side. Different zones can share a plain name (America/New_York and
 * America/Detroit are both "Eastern Time"), so then both keep their ids and stay distinct.
 */
export function formatTimeZonePair(
  first: string,
  second: string,
  locale?: string,
  atUtc?: string,
): [first: string, second: string] {
  const firstName = formatTimeZoneName(first, locale, atUtc);
  const secondName = formatTimeZoneName(second, locale, atUtc);
  return firstName === secondName ? [first, second] : [firstName, secondName];
}
