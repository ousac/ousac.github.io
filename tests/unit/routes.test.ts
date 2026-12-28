import { describe, expect, it } from 'vitest';

import {
  conferenceRoute,
  isCurrentPage,
  mainNav,
  routes,
  scheduleRoute,
  speakersRoute,
} from '@/lib/routes';

describe('routes', () => {
  it('ends every internal address in a slash, before any #', () => {
    const all = [
      ...Object.values(routes),
      conferenceRoute(2027),
      scheduleRoute(2027),
      speakersRoute(2027),
    ];
    for (const route of all) {
      expect(route.split('#')[0]).toMatch(/\/$/);
    }
  });

  it('builds the yearly addresses', () => {
    expect(conferenceRoute(2027)).toBe('/conference/2027/');
    expect(scheduleRoute(2026)).toBe('/conference/2026/schedule/');
    expect(speakersRoute(2026)).toBe('/conference/2026/speakers/');
  });
});

describe('mainNav', () => {
  const nav = mainNav(2027);
  const currentLabels = (pathname: string) =>
    nav
      .filter((item) => isCurrentPage(item, pathname))
      .map((item) => item.label);

  it('lists the menu in order, with Conference on the current year', () => {
    expect(nav.map((item) => [item.label, item.href])).toEqual([
      ['About', '/about/'],
      ['Clubs', '/members/'],
      ['Conference', '/conference/2027/'],
      ['Past conferences', '/conference/#past'],
      ['Sponsor', '/sponsor/'],
    ]);
  });

  it('marks the page you are on, with or without the last slash', () => {
    expect(currentLabels('/about/')).toEqual(['About']);
    expect(currentLabels('/about')).toEqual(['About']);
    expect(currentLabels('/members/')).toEqual(['Clubs']);
    expect(currentLabels('/sponsor/')).toEqual(['Sponsor']);
  });

  it('marks Conference on any conference page, whatever the year', () => {
    expect(currentLabels('/conference/2027/')).toEqual(['Conference']);
    expect(currentLabels('/conference/2025/')).toEqual(['Conference']);
    expect(currentLabels('/conference/2026/schedule/')).toEqual(['Conference']);
    expect(currentLabels('/conference/')).toEqual(['Conference']);
  });

  it('marks nothing on the homepage or a policy page', () => {
    expect(currentLabels('/')).toEqual([]);
    expect(currentLabels('/privacy/')).toEqual([]);
    expect(currentLabels('/aboutus/')).toEqual([]);
  });
});
