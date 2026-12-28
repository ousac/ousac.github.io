// The facts given to search engines, checked against made-up content.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import JsonLd from '@/components/JsonLd';
import type {
  Conference,
  ConferenceEvent,
  Settings,
} from '@/lib/content/schema';
import {
  eventJsonLd,
  organizationJsonLd,
  websiteJsonLd,
} from '@/lib/structured-data';

const settings: Settings = {
  currentYear: 2027,
  siteUrl: 'https://www.example.org',
  shortName: 'OUSAC',
  name: 'Ontario Universities Sports Analytics Coalition',
  description: 'A coalition of clubs.',
  footerNote: 'Student-run.',
  email: 'hello@example.org',
  emailSubjects: {
    sponsor: 'Sponsoring',
    clubs: 'Joining',
    privacy: 'Privacy',
    footer: 'Hello',
  },
  sponsorPackageUrl: 'https://example.org/package',
  socials: {
    instagram: 'https://www.instagram.com/example/',
    linkedin: 'https://www.linkedin.com/company/example/',
    x: 'https://x.com/example',
    youtube: 'https://www.youtube.com/@example',
  },
};

const venue = {
  name: 'Bahen Centre for Information Technology',
  room: 'BA 1160',
  streetAddress: '40 St. George St',
  postalCode: 'M5S 2E4',
  mapUrl: 'https://example.org/map',
  directions: [],
};

const conference = (
  event: Partial<ConferenceEvent> = {},
  rest: Partial<Conference> = {}
): Conference => ({
  event: {
    year: 2027,
    date: '2027-03-20',
    city: 'Toronto',
    summary: 'Students present research.',
    venue,
    registration: { status: 'not-open' },
    abstracts: { status: 'not-open' },
    ...event,
  },
  ...rest,
});

const IMAGE = '/img/og/2027.png';

/** The Event data as a plain record, so a test can read any field. */
const eventData = (...args: Parameters<typeof conference>) =>
  eventJsonLd(conference(...args), settings, IMAGE) as Record<string, unknown>;

describe('organizationJsonLd', () => {
  it('names the coalition with its logo, description, email and social links', () => {
    expect(organizationJsonLd(settings)).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'Ontario Universities Sports Analytics Coalition',
      alternateName: 'OUSAC',
      url: 'https://www.example.org/',
      logo: 'https://www.example.org/img/ousac-logo.webp',
      description: 'A coalition of clubs.',
      email: 'hello@example.org',
      sameAs: [
        'https://www.instagram.com/example/',
        'https://www.linkedin.com/company/example/',
        'https://x.com/example',
        'https://www.youtube.com/@example',
      ],
    });
  });
});

describe('websiteJsonLd', () => {
  it('gives the short name search results should show for the site', () => {
    expect(websiteJsonLd(settings)).toEqual({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'OUSAC',
      alternateName: 'Ontario Universities Sports Analytics Coalition',
      url: 'https://www.example.org/',
    });
  });
});

describe('eventJsonLd', () => {
  it('is left out for a year with no date', () => {
    expect(
      eventJsonLd(conference({ date: undefined }), settings, IMAGE)
    ).toBeNull();
  });

  it('is left out for a year with no venue and no city, as there is no place to give', () => {
    expect(
      eventJsonLd(
        conference({ venue: undefined, city: undefined }),
        settings,
        IMAGE
      )
    ).toBeNull();
  });

  it('describes a dated year at its venue', () => {
    expect(eventData()).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: 'OUSAC 2027',
      description: 'Students present research.',
      url: 'https://www.example.org/conference/2027/',
      image: 'https://www.example.org/img/og/2027.png',
      startDate: '2027-03-20',
      endDate: '2027-03-20',
      location: {
        '@type': 'Place',
        name: 'Bahen Centre for Information Technology',
        address: {
          '@type': 'PostalAddress',
          streetAddress: '40 St. George St',
          addressLocality: 'Toronto',
          addressRegion: 'ON',
          postalCode: 'M5S 2E4',
          addressCountry: 'CA',
        },
      },
      organizer: {
        '@type': 'Organization',
        name: 'Ontario Universities Sports Analytics Coalition',
        url: 'https://www.example.org/',
      },
    });
  });

  it('says nothing it was not told: no tickets, status, performers or price', () => {
    const data = eventData();

    for (const key of ['offers', 'eventStatus', 'performer']) {
      expect(data).not.toHaveProperty(key);
    }
    expect(JSON.stringify(data)).not.toContain('price');
  });

  it('links to registration while it is open, with no invented price', () => {
    const { offers } = eventData({
      registration: { status: 'open', url: 'https://example.org/register' },
    });

    expect(offers).toEqual({
      '@type': 'Offer',
      url: 'https://example.org/register',
    });
  });

  it('says when registration closes: the end of the deadline day in Toronto', () => {
    const { offers } = eventData({
      registration: {
        status: 'open',
        url: 'https://example.org/register',
        deadline: '2027-03-10',
      },
    });

    // 10 March 2027 is before the clocks go forward: five hours behind UTC.
    expect(offers).toEqual({
      '@type': 'Offer',
      url: 'https://example.org/register',
      validThrough: '2027-03-10T23:59:00-05:00',
    });
  });

  it('drops the registration link once registration has closed', () => {
    const data = eventData({
      registration: { status: 'closed', url: 'https://example.org/register' },
    });

    expect(data).not.toHaveProperty('offers');
  });

  it('gives only the city when there is no venue yet', () => {
    expect(eventData({ venue: undefined }).location).toEqual({
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Toronto',
        addressRegion: 'ON',
        addressCountry: 'CA',
      },
    });
  });

  it('leaves the city out of the address when it is not known', () => {
    const { location } = eventData({ city: undefined }) as {
      location: { address: Record<string, string> };
    };

    expect(location.address).not.toHaveProperty('addressLocality');
    expect(location.address.streetAddress).toBe('40 St. George St');
    expect(JSON.stringify(location)).not.toContain('Toronto');
  });

  it('lists the speakers as performers', () => {
    const person = (id: string, firstName: string, lastName: string) => ({
      id,
      firstName,
      lastName,
      role: 'Analyst',
      organization: 'A Team',
      image: '/img/speakers/a.webp',
      category: 'keynote' as const,
    });
    const { performer } = eventData(
      {},
      { speakers: [person('a', 'Ada', 'Okafor'), person('b', 'Ben', 'Li')] }
    );

    expect(performer).toEqual([
      { '@type': 'Person', name: 'Ada Okafor' },
      { '@type': 'Person', name: 'Ben Li' },
    ]);
  });

  describe('with a schedule', () => {
    const item = (id: string, start: string, end?: string) => ({
      id,
      start,
      end,
      title: 'Session',
      type: 'talk' as const,
      speakerIds: [],
    });

    it('gives the first start and last end in Toronto time, whatever order the file is in', () => {
      // 14 March 2026 is after the clocks go forward: four hours behind UTC.
      const data = eventData(
        { year: 2026, date: '2026-03-14' },
        {
          schedule: [item('b', '13:00', '17:30'), item('a', '09:00', '09:50')],
        }
      );

      expect(data.startDate).toBe('2026-03-14T09:00:00-04:00');
      expect(data.endDate).toBe('2026-03-14T17:30:00-04:00');
    });

    it('uses winter time for a winter date', () => {
      const data = eventData(
        { date: '2027-01-16' },
        { schedule: [item('a', '09:00', '16:00')] }
      );

      expect(data.startDate).toBe('2027-01-16T09:00:00-05:00');
    });

    it('gives the day alone as the end when the last session has no end time', () => {
      const data = eventData(
        {},
        { schedule: [item('a', '09:00', '09:50'), item('b', '13:00')] }
      );

      expect(data.startDate).toBe('2027-03-20T09:00:00-04:00');
      expect(data.endDate).toBe('2027-03-20');
    });

    it('gives the latest end when sessions overlap, not the end of the last to start', () => {
      const { endDate } = eventData(
        {},
        { schedule: [item('a', '13:00', '17:00'), item('b', '14:00', '15:00')] }
      );

      expect(endDate).toBe('2027-03-20T17:00:00-04:00');
    });

    it('gives the latest end when a session without one starts before it', () => {
      const { endDate } = eventData(
        {},
        { schedule: [item('a', '13:00', '17:00'), item('b', '14:00')] }
      );

      expect(endDate).toBe('2027-03-20T17:00:00-04:00');
    });

    it('gives the day alone when a session without an end starts as the others finish', () => {
      const { endDate } = eventData(
        {},
        { schedule: [item('a', '13:00', '17:00'), item('b', '17:00')] }
      );

      expect(endDate).toBe('2027-03-20');
    });
  });
});

describe('JsonLd', () => {
  const render = (data: object) =>
    renderToStaticMarkup(createElement(JsonLd, { data }));

  it('writes the data into a script that search engines read', () => {
    const html = render({ '@type': 'Event', name: 'OUSAC 2027' });

    expect(html).toMatch(/^<script type="application\/ld\+json">/);
    expect(JSON.parse(html.replace(/<\/?script[^>]*>/g, ''))).toEqual({
      '@type': 'Event',
      name: 'OUSAC 2027',
    });
  });

  it('keeps content from closing the script early', () => {
    const summary = 'Talks</script><script>alert(1)</script><!-- & more';
    const html = render({ description: summary });
    const inside = html.slice(html.indexOf('>') + 1, html.lastIndexOf('<'));

    expect(inside).not.toContain('<');
    expect(html.match(/<\/script>/g)).toHaveLength(1);
    // Still the same words once read back.
    expect(JSON.parse(inside)).toEqual({ description: summary });
  });
});
