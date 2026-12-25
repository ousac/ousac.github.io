// Date helpers. Every date on the site is a Toronto date, whatever zone the
// visitor or the build machine is in. Safe to use in the browser.

export const SITE_TIME_ZONE = 'America/Toronto';

const longDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: SITE_TIME_ZONE,
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});

/** '2027-03-20' -> 'Saturday, March 20, 2027' */
export function formatDate(date: string): string {
  // Noon UTC falls on the same calendar day in Toronto all year.
  return longDate.format(new Date(`${date}T12:00:00Z`));
}

const shortDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: SITE_TIME_ZONE,
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});

/** '2027-03-20' -> 'March 20, 2027', for places with little room. */
export function formatShortDate(date: string): string {
  return shortDate.format(new Date(`${date}T12:00:00Z`));
}

const offsetAt = new Intl.DateTimeFormat('en-CA', {
  timeZone: SITE_TIME_ZONE,
  timeZoneName: 'longOffset',
});

/** How far Toronto is from UTC at a moment: '-04:00' or '-05:00'. */
const torontoOffset = (moment: string): string | undefined =>
  offsetAt
    .formatToParts(new Date(moment))
    .find((part) => part.type === 'timeZoneName')
    ?.value.replace('GMT', '');

/**
 * A Toronto date and time as computers exchange it:
 * ('2026-03-14', '09:00') -> '2026-03-14T09:00:00-04:00'.
 * The ending is how far Toronto is behind UTC then: 4 hours in summer time,
 * 5 in winter.
 */
export function torontoDateTime(date: string, time: string): string {
  const local = `${date}T${time}:00`;
  // Read as UTC, the time is a few hours early, which on a day the clocks
  // change can be before the change. The offset found there leads to within
  // an hour of the real moment, on the right side of the change, so the
  // offset there is the right one.
  const nearby = torontoOffset(`${local}Z`);
  return `${local}${torontoOffset(`${local}${nearby}`)}`;
}

/** '13:30' -> '1:30 pm' */
export function formatTime(time: string): string {
  const [hours, minutes] = time.split(':');
  const hour = Number(hours);
  return `${hour % 12 || 12}:${minutes} ${hour < 12 ? 'am' : 'pm'}`;
}
