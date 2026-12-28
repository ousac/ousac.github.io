// Decides which state the conference is in: before, on or after its day. The
// homepage, the list of conferences and the year pages follow it. Safe to
// use in the browser.
import { SITE_TIME_ZONE } from './dates';

export type ConferencePhase = 'tba' | 'upcoming' | 'live' | 'past';

const torontoDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: SITE_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** The calendar day in Toronto at this moment, as YYYY-MM-DD. */
function torontoDate(now: Date): string {
  const parts = Object.fromEntries(
    torontoDay.formatToParts(now).map((part) => [part.type, part.value])
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/**
 * `date` is the conference day as YYYY-MM-DD, or undefined if not announced.
 * The conference is 'live' for the whole of that day in Toronto.
 */
export function getConferencePhase(
  date: string | undefined,
  now: Date
): ConferencePhase {
  if (!date) return 'tba';

  // YYYY-MM-DD strings sort in date order, so plain comparison works.
  const today = torontoDate(now);
  if (today < date) return 'upcoming';
  if (today === date) return 'live';
  return 'past';
}
