import { describe, expect, it } from 'vitest';

import type { Conference } from '@/lib/content/schema';
import { oldLinks } from '@/lib/old-links';

import { year } from './fixtures';

const venue = {
  name: 'Bahen Centre',
  streetAddress: '40 St. George St',
  postalCode: 'M5S 2E4',
  mapUrl: 'https://example.com/map',
  directions: [],
};
const schedule = [
  {
    id: 'a',
    start: '09:00',
    type: 'keynote' as const,
    title: 'Keynote',
    speakerIds: [],
  },
];
const speakers = [
  {
    id: 's1',
    firstName: 'Ada',
    lastName: 'Okafor',
    role: 'Data Scientist',
    organization: 'Toronto FC',
    image: '/img/speakers/ada.webp',
    category: 'keynote' as const,
  },
];
const dataChallenge = { title: 'Data challenge', text: 'It has ended.' };

const withVenue = (value: number) => year(value, {}, { venue });
/** A year with a schedule, speakers and a data challenge. */
const fullYear = (value: number) =>
  year(value, { schedule, speakers }, { dataChallenge });

// Like the site today: 2027 is current and has only a venue.
const site = [withVenue(2027), fullYear(2026), year(2025)];
const targets = (conferences: Conference[], currentYear: number) =>
  Object.fromEntries(
    oldLinks(conferences, currentYear).map(({ from, to }) => [from, to])
  );

describe('oldLinks', () => {
  it('sends each old address to its new page and section', () => {
    expect(targets(site, 2027)).toEqual({
      '/conference/schedule/': '/conference/2026/schedule/',
      '/conference/speakers/': '/conference/2026/speakers/',
      '/conference/venue/': '/conference/2027/#venue',
      '/conference/student-competition/': '/conference/2027/#present',
      '/conference/data-challenge/': '/conference/2026/#data-challenge',
      '/conference/sponsors/': '/sponsor/',
      '/past-conferences/': '/conference/#past',
      '/register/': '/conference/2027/#register',
    });
  });

  it('follows the newest year that has the content, in any order', () => {
    const later = [year(2025), fullYear(2028), withVenue(2027), fullYear(2026)];
    expect(targets(later, 2028)).toMatchObject({
      '/conference/schedule/': '/conference/2028/schedule/',
      '/conference/speakers/': '/conference/2028/speakers/',
      '/conference/venue/': '/conference/2027/#venue',
      '/conference/data-challenge/': '/conference/2028/#data-challenge',
      '/conference/student-competition/': '/conference/2028/#present',
      '/register/': '/conference/2028/#register',
    });
  });

  it('ignores a year prepared early, after the current one', () => {
    const early = fullYear(2028);
    const everything = { ...early, event: { ...early.event, venue } };

    expect(targets([everything, ...site], 2027)).toEqual(targets(site, 2027));
  });

  it('falls back to the list of conferences when no year has the content', () => {
    expect(targets([year(2027)], 2027)).toMatchObject({
      '/conference/schedule/': '/conference/',
      '/conference/speakers/': '/conference/',
      '/conference/venue/': '/conference/',
      '/conference/data-challenge/': '/conference/',
    });
  });

  it('ends every address in a slash, before any #, and names where it goes', () => {
    for (const { from, to, label } of oldLinks(site, 2027)) {
      expect(from).toMatch(/^\/.*\/$/);
      expect(to.split('#')[0]).toMatch(/^\/.*\/$|^\/$/);
      expect(label).not.toBe('');
    }
  });
});
