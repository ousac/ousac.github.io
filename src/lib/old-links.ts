// Addresses the old site used, and where each one goes now. Every one keeps
// a small page that sends visitors on (see ForwardPage), so printed and
// shared links still work. No file access here, so the browser tests use
// this too and always agree with the pages.
import type { Conference } from './content/schema';
import {
  conferenceRoute,
  routes,
  scheduleRoute,
  speakersRoute,
} from './routes';

export type OldLink = {
  /** The old address. */
  from: string;
  /** The new address, with the #section if there is one. */
  to: string;
  /** What the new page is, to finish the sentence "Go to ...". */
  label: string;
};

/**
 * The old addresses. Schedule, speakers, venue and data challenge go to the
 * newest year that has one, so this list needs no edit when a year is added.
 * A year after the current one, prepared early, waits for its turn.
 * Registering and presenting go to the current year.
 */
export function oldLinks(
  conferences: Conference[],
  currentYear: number
): OldLink[] {
  /** The newest year, up to the current one, for which `has` is true. */
  const newestYear = (has: (conference: Conference) => boolean) => {
    const years = conferences
      .filter(has)
      .map(({ event }) => event.year)
      .filter((year) => year <= currentYear);
    return years.length > 0 ? Math.max(...years) : undefined;
  };
  /** A link into that year, or to the list of conferences if there is none. */
  const toYear = (
    year: number | undefined,
    to: (year: number) => string,
    label: (year: number) => string
  ) =>
    year === undefined
      ? { to: routes.conferences, label: 'the list of conferences' }
      : { to: to(year), label: label(year) };

  return [
    {
      from: '/conference/schedule/',
      ...toYear(
        newestYear(({ schedule }) => Boolean(schedule)),
        scheduleRoute,
        (year) => `the ${year} schedule`
      ),
    },
    {
      from: '/conference/speakers/',
      ...toYear(
        newestYear(({ speakers }) => Boolean(speakers)),
        speakersRoute,
        (year) => `the ${year} speakers`
      ),
    },
    {
      from: '/conference/venue/',
      ...toYear(
        newestYear(({ event }) => Boolean(event.venue)),
        (year) => `${conferenceRoute(year)}#venue`,
        (year) => `the ${year} venue`
      ),
    },
    {
      from: '/conference/student-competition/',
      to: `${conferenceRoute(currentYear)}#present`,
      label: `the OUSAC ${currentYear} conference`,
    },
    {
      from: '/conference/data-challenge/',
      ...toYear(
        newestYear(({ event }) => Boolean(event.dataChallenge)),
        (year) => `${conferenceRoute(year)}#data-challenge`,
        (year) => `the ${year} data challenge`
      ),
    },
    {
      from: '/conference/sponsors/',
      to: routes.sponsor,
      label: 'the sponsor page',
    },
    {
      from: '/past-conferences/',
      to: routes.past,
      label: 'past conferences',
    },
    {
      from: '/register/',
      to: `${conferenceRoute(currentYear)}#register`,
      label: `the OUSAC ${currentYear} conference`,
    },
  ];
}
