// The facts about OUSAC and its conferences in the form search engines read
// (schema.org). Everything comes from content/, so it always matches the
// page, and nothing is given that the content does not say. No file access
// here.
//
// Google's rules for these:
//   https://developers.google.com/search/docs/appearance/structured-data/organization
//   https://developers.google.com/search/docs/appearance/structured-data/event
//   https://developers.google.com/search/docs/appearance/site-names
import type { Conference, ScheduleItem, Settings } from './content/schema';
import { torontoDateTime } from './dates';
import { conferenceRoute, routes } from './routes';

/** The large logo, made by `npm run images`. The header has a smaller one. */
const LOGO = '/img/ousac-logo.webp';

/** A whole web address for a path on this site: '/about/'. */
const absoluteUrl = (settings: Settings, path: string): string =>
  `${settings.siteUrl.replace(/\/$/, '')}${path}`;

/** The coalition itself. Goes on the homepage. */
export function organizationJsonLd(settings: Settings): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: settings.name,
    alternateName: settings.shortName,
    url: absoluteUrl(settings, routes.home),
    logo: absoluteUrl(settings, LOGO),
    description: settings.description,
    email: settings.email,
    sameAs: Object.values(settings.socials),
  };
}

/**
 * The site's name for search results: the short one, with the full one as
 * the other name. Goes on the homepage.
 */
export function websiteJsonLd(settings: Settings): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: settings.shortName,
    alternateName: settings.name,
    url: absoluteUrl(settings, routes.home),
  };
}

/**
 * When the day starts and ends. With a schedule these are the first start
 * and the latest end, in Toronto time. The day alone is given, as Google asks
 * when a time is not known, without a schedule, or as the end when a session
 * with no end time starts at or after the latest end.
 */
function eventTimes(date: string, schedule: ScheduleItem[] = []) {
  // Times are written HH:MM, so they sort in time order as text.
  const firstStart = schedule
    .map(({ start }) => start)
    .sort()
    .at(0);
  const latestEnd = schedule
    .flatMap(({ end }) => end ?? [])
    .sort()
    .at(-1);
  const endIsKnown =
    latestEnd && !schedule.some(({ start, end }) => !end && start >= latestEnd);

  return {
    startDate: firstStart ? torontoDateTime(date, firstStart) : date,
    endDate: endIsKnown ? torontoDateTime(date, latestEnd) : date,
  };
}

/**
 * One year's conference. Goes on that year's page.
 *
 * Returns null when the year has no date, or neither a venue nor a city:
 * Google requires a start date and a place, and none is made up here.
 * Parts of the address that are not known are left out. Registration is
 * linked only while it is open, with no price, since content/ has none.
 * Whether people can attend online is left out too: Google wants the web
 * address of the online place with it, and content/ has none.
 * `imagePath` is the share image to show.
 */
export function eventJsonLd(
  conference: Conference,
  settings: Settings,
  imagePath: string
): object | null {
  const { event, speakers, schedule } = conference;
  const { year, date, city, venue, registration } = event;
  if (!date || !(venue || city)) return null;

  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: `${settings.shortName} ${year}`,
    description: event.summary,
    url: absoluteUrl(settings, conferenceRoute(year)),
    image: absoluteUrl(settings, imagePath),
    ...eventTimes(date, schedule),
    location: {
      '@type': 'Place',
      ...(venue && { name: venue.name }),
      address: {
        '@type': 'PostalAddress',
        ...(venue && { streetAddress: venue.streetAddress }),
        ...(city && { addressLocality: city }),
        // Every OUSAC conference is held in Ontario.
        addressRegion: 'ON',
        ...(venue && { postalCode: venue.postalCode }),
        addressCountry: 'CA',
      },
    },
    organizer: {
      '@type': 'Organization',
      name: settings.name,
      url: absoluteUrl(settings, routes.home),
    },
    ...(speakers && {
      performer: speakers.map(({ firstName, lastName }) => ({
        '@type': 'Person',
        name: `${firstName} ${lastName}`,
      })),
    }),
    ...(registration.status === 'open' &&
      registration.url && {
        offers: {
          '@type': 'Offer',
          url: registration.url,
          // Registration is open until the end of the deadline day.
          ...(registration.deadline && {
            validThrough: torontoDateTime(registration.deadline, '23:59'),
          }),
        },
      }),
  };
}
