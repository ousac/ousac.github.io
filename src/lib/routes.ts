// Every internal address on the site, in one place. Each ends in a slash
// (before any #) because the site is built with `trailingSlash: true`.
// Safe to use in the browser.
import type { Conference } from './content/schema';

export const routes = {
  home: '/',
  about: '/about/',
  clubs: '/members/',
  conferences: '/conference/',
  past: '/conference/#past',
  sponsor: '/sponsor/',
  privacy: '/privacy/',
  conduct: '/code-of-conduct/',
} as const;

export const conferenceRoute = (year: number): string =>
  `${routes.conferences}${year}/`;
export const scheduleRoute = (year: number): string =>
  `${conferenceRoute(year)}schedule/`;
export const speakersRoute = (year: number): string =>
  `${conferenceRoute(year)}speakers/`;

/**
 * Every real page, for the sitemap: the main pages, each conference year,
 * and a year's schedule and speakers pages when it has them. Pages that only
 * forward an old address (src/lib/old-links.ts) are not real pages.
 */
export function sitePages(conferences: Conference[]): string[] {
  return [
    routes.home,
    routes.about,
    routes.clubs,
    routes.conferences,
    ...conferences.flatMap(({ event, schedule, speakers }) => [
      conferenceRoute(event.year),
      ...(schedule ? [scheduleRoute(event.year)] : []),
      ...(speakers ? [speakersRoute(event.year)] : []),
    ]),
    routes.sponsor,
    routes.privacy,
    routes.conduct,
  ];
}

export type NavItem = {
  label: string;
  href: string;
  /** Pages under this address mark the item as the current page. */
  section?: string;
};

/** The header menu, in order. "Conference" opens the current year. */
export function mainNav(currentYear: number): NavItem[] {
  return [
    { label: 'About', href: routes.about, section: routes.about },
    { label: 'Clubs', href: routes.clubs, section: routes.clubs },
    {
      label: 'Conference',
      href: conferenceRoute(currentYear),
      section: routes.conferences,
    },
    // A link to part of a page, so it is never the current page itself.
    { label: 'Past conferences', href: routes.past },
    { label: 'Sponsor', href: routes.sponsor, section: routes.sponsor },
  ];
}

/** `pathname` is the address being viewed, with or without its last slash. */
export function isCurrentPage(item: NavItem, pathname: string): boolean {
  if (!item.section) return false;
  const path = pathname.endsWith('/') ? pathname : `${pathname}/`;
  return path.startsWith(item.section);
}
