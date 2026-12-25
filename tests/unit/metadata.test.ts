// Titles, descriptions, share images and the sitemap's list of pages.
import { existsSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import type { Conference, ConferenceEvent } from '@/lib/content/schema';
import { conferences, settings } from '@/lib/content';
import {
  conferenceDescription,
  fitDescription,
  pageMetadata,
  shareImages,
} from '@/lib/metadata';
import { sitePages } from '@/lib/routes';
import {
  checkShareImages,
  shareImageFor,
  shareImagePath,
  shareImageText,
  type ShareImageRecord,
} from '@/lib/share-images';

const event = (extra: Partial<ConferenceEvent> = {}): ConferenceEvent => ({
  year: 2027,
  date: '2027-03-20',
  city: 'Toronto',
  summary:
    'Students present sports analytics research and meet people who work in the industry.',
  registration: { status: 'not-open' },
  abstracts: { status: 'not-open' },
  ...extra,
});

const sentence = (length: number) => `${'a'.repeat(length - 1)}.`;

describe('fitDescription', () => {
  it('leaves a description that fits alone', () => {
    expect(fitDescription('OUSAC is a coalition. It runs a conference.')).toBe(
      'OUSAC is a coalition. It runs a conference.'
    );
  });

  it('keeps the whole sentences that fit in 160 characters', () => {
    const text = `${sentence(70)} ${sentence(70)} ${sentence(70)}`;

    expect(fitDescription(text)).toBe(`${sentence(70)} ${sentence(70)}`);
  });

  it.each([
    'at the University of Toronto on St. George Street',
    'with a keynote by Dr. Ada Okafor',
    'with a keynote by Prof. Ada Okafor',
    'on zone vs. man-to-man defence',
    'at the U. of Toronto',
    'with a talk by Mr. Okafor',
    'with a talk by Ms. Okafor',
    'with a talk by Mrs. Okafor',
    'with John Okafor Sr. and his team',
    'with John Okafor Jr. and his team',
    'in many sports, e.g. hockey',
    'in one sport, i.e. hockey',
  ])('does not take an abbreviation for the end: "%s"', (words) => {
    // The long last words do not fit, so the text has to be cut.
    const text = `Students present their research ${words}, ${'and more '.repeat(20).trim()}.`;
    const fitted = fitDescription(text);

    expect(fitted).toContain(words);
    expect(fitted).toMatch(/…$/);
    expect(fitted.length).toBeLessThanOrEqual(160);
  });

  it('leaves out a whole sentence rather than stop at an abbreviation in it', () => {
    const text = `${sentence(100)} Join us at 40 St. George Street, ${sentence(60)}`;

    expect(fitDescription(text)).toBe(sentence(100));
  });

  it('goes on past a first sentence too short to be a description', () => {
    const fitted = fitDescription(`Welcome! ${'word '.repeat(60).trim()}.`);

    expect(fitted).toMatch(/^Welcome! word .*…$/);
    expect(fitted.length).toBeGreaterThanOrEqual(50);
    expect(fitted.length).toBeLessThanOrEqual(160);
  });

  it('cuts one very long sentence between words and marks the cut', () => {
    const fitted = fitDescription(`${'word '.repeat(60).trim()}.`);

    expect(fitted.length).toBeLessThanOrEqual(160);
    expect(fitted).toMatch(/ word…$/);
  });
});

describe('conferenceDescription', () => {
  it('starts with the year, date and city, then the summary', () => {
    expect(conferenceDescription(event())).toBe(
      'OUSAC 2027 conference, March 20, 2027, Toronto. Students present sports analytics research and meet people who work in the industry.'
    );
  });

  it('leaves out what is not known', () => {
    expect(conferenceDescription(event({ city: undefined }))).toMatch(
      /^OUSAC 2027 conference, March 20, 2027\. Students/
    );
    expect(
      conferenceDescription(event({ city: undefined, date: undefined }))
    ).toMatch(/^OUSAC 2027 conference\. Students/);
  });

  it('never promises what stops being true after the day', () => {
    expect(conferenceDescription(event())).not.toMatch(
      /upcoming|next|soon|register/i
    );
  });

  it('stays within 50 to 160 characters however long the summary is', () => {
    const summaries = [
      sentence(30),
      sentence(112),
      sentence(120),
      `${sentence(100)} ${sentence(100)}`,
      `${'long '.repeat(80).trim()}.`,
    ];

    for (const summary of summaries) {
      const { length } = conferenceDescription(event({ summary }));
      expect(length).toBeGreaterThanOrEqual(50);
      expect(length).toBeLessThanOrEqual(160);
    }
  });

  it('keeps the whole summary by dropping the date and city when both do not fit', () => {
    const summary = sentence(125);

    expect(conferenceDescription(event({ summary }))).toBe(
      `OUSAC 2027 conference. ${summary}`
    );
  });

  it('goes on past a very short first sentence when there is no date or city', () => {
    const description = conferenceDescription(
      event({
        summary: `Welcome! ${'word '.repeat(60).trim()}.`,
        date: undefined,
        city: undefined,
      })
    );

    expect(description).toMatch(/^OUSAC 2027 conference\. Welcome! word .*…$/);
    expect(description.length).toBeLessThanOrEqual(160);
  });

  it('asks for a longer summary only when there is too little to show', () => {
    expect(() =>
      conferenceDescription(
        event({ summary: 'Talks.', date: undefined, city: undefined })
      )
    ).toThrow(/content\/2027\/event\.ts: summary .* full sentence/);
  });
});

describe('pageMetadata', () => {
  const page = {
    title: 'About',
    description: sentence(80),
    path: '/about/',
  };

  it('gives the page its own address, title, description and the general share image', () => {
    const metadata = pageMetadata(page);

    expect(metadata.title).toBe('About');
    expect(metadata.alternates).toEqual({ canonical: '/about/' });
    expect(metadata.openGraph).toMatchObject({
      url: '/about/',
      title: 'About | OUSAC',
      description: page.description,
      images: [{ url: '/img/og/general.png', width: 1200, height: 630 }],
    });
    expect(metadata.twitter).toMatchObject({
      card: 'summary_large_image',
      images: ['/img/og/general.png'],
    });
  });

  it("uses a conference year's own share image, or the general one while that is out of date", () => {
    for (const { event: content } of conferences) {
      const { year } = content;
      const metadata = pageMetadata({ ...page, year });

      expect(metadata.openGraph?.images).toMatchObject([
        {
          url: shareImagePath(
            shareImages.yearsUsingGeneral.includes(year) ? undefined : year
          ),
        },
      ]);
    }
  });

  it('can leave the site name off a title that already has it', () => {
    const metadata = pageMetadata({
      ...page,
      title: 'OUSAC | Coalition',
      absoluteTitle: true,
    });

    expect(metadata.title).toEqual({ absolute: 'OUSAC | Coalition' });
    expect(metadata.openGraph?.title).toBe('OUSAC | Coalition');
  });

  it('refuses a description search engines would cut off or ignore', () => {
    expect(() => pageMetadata({ ...page, description: sentence(161) })).toThrow(
      /\/about\/.*161 characters/
    );
    expect(() => pageMetadata({ ...page, description: 'Short.' })).toThrow(
      /\/about\/.*6 characters/
    );
  });
});

describe('shareImageText', () => {
  it('shows the year, date and city for a conference', () => {
    expect(shareImageText(settings, 5, event())).toEqual({
      heading: 'OUSAC 2027',
      lead: 'March 20, 2027 · Toronto',
      note: 'Sports analytics conference',
    });
  });

  it('leaves out a date or city that is not known, with nothing made up', () => {
    expect(shareImageText(settings, 5, event({ city: undefined })).lead).toBe(
      'March 20, 2027'
    );
    expect(
      shareImageText(settings, 5, event({ city: undefined, date: undefined }))
    ).not.toHaveProperty('lead');
  });

  it('shows the coalition on the general image', () => {
    expect(shareImageText(settings, 5)).toEqual({
      heading: settings.name,
      lead: 'Five university sports analytics clubs',
    });
  });

  it('holds nothing that goes stale after the day', () => {
    const words = JSON.stringify(shareImageText(settings, 5, event()));

    expect(words).not.toMatch(/register|upcoming|next|soon|save the date/i);
  });
});

describe('checkShareImages', () => {
  const years = [{ event: event() }, { event: event({ year: 2026 }) }];
  const made = {
    general: shareImageText(settings, 5),
    '2027': shareImageText(settings, 5, years[0].event),
    '2026': shareImageText(settings, 5, years[1].event),
  };
  const check = (
    record: ShareImageRecord = made,
    exists: (path: string) => boolean = () => true,
    list: Conference[] = years
  ) => checkShareImages(settings, 5, list, record, exists);

  it('finds nothing wrong when every image is there and up to date', () => {
    expect(check()).toEqual({
      errors: [],
      warnings: [],
      yearsUsingGeneral: [],
    });
  });

  it('only warns when a year has no image, and that year uses the general one', () => {
    const { errors, warnings, yearsUsingGeneral } = check(
      made,
      (path) => path !== shareImagePath(2027)
    );

    expect(errors).toEqual([]);
    expect(yearsUsingGeneral).toEqual([2027]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('public/img/og/2027.png');
    expect(warnings[0]).toContain('general');
    expect(warnings[0]).toContain('npm run og');
  });

  it('only warns about a year added after the images were made', () => {
    const list = [...years, { event: event({ year: 2028 }) }];
    const { errors, warnings, yearsUsingGeneral } = check(
      made,
      (path) => path !== shareImagePath(2028),
      list
    );

    expect(errors).toEqual([]);
    expect(yearsUsingGeneral).toEqual([2028]);
    expect(warnings.join('\n')).toMatch(/2028\.png[\s\S]*npm run og/);
  });

  it('only warns when a date or city changed after the image was made, and stops using the image that states the old one', () => {
    const moved = [{ event: event({ date: '2027-03-27' }) }, years[1]];
    const { errors, warnings, yearsUsingGeneral } = check(
      made,
      () => true,
      moved
    );

    expect(errors).toEqual([]);
    expect(yearsUsingGeneral).toEqual([2027]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('public/img/og/2027.png');
    expect(warnings[0]).toContain('March 27, 2027');
    expect(warnings[0]).toContain('npm run og');
  });

  it('warns about an out-of-date general image and goes on using it', () => {
    const stale = { ...made, general: shareImageText(settings, 4) };
    const { errors, warnings, yearsUsingGeneral } = check(stale);

    expect(errors).toEqual([]);
    expect(yearsUsingGeneral).toEqual([]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/general\.png[\s\S]*npm run og/);
  });

  it('stops the build only when the general image is missing', () => {
    const { errors, warnings } = check(
      made,
      (path) => path !== shareImagePath()
    );

    expect(warnings).toEqual([]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('public/img/og/general.png');
    expect(errors[0]).toContain('npm run og');
  });
});

describe('shareImageFor', () => {
  it("is the year's own image when that image can be used", () => {
    expect(shareImageFor(settings, 5, event(), [])).toEqual({
      url: '/img/og/2027.png',
      width: 1200,
      height: 630,
      alt: 'OUSAC 2027. Sports analytics conference. March 20, 2027 · Toronto',
    });
  });

  it('is the general image, described as such, for a year without a usable image', () => {
    const image = shareImageFor(settings, 5, event(), [2027]);

    expect(image.url).toBe('/img/og/general.png');
    expect(image.alt).toBe(shareImageFor(settings, 5).alt);
    expect(image.alt).not.toMatch(/2027/);
  });

  it('is the general image for a page that belongs to no year', () => {
    expect(shareImageFor(settings, 5, undefined, [2027]).url).toBe(
      '/img/og/general.png'
    );
  });
});

describe('the share images in public/', () => {
  it('never stop the site being published', () => {
    expect(shareImages.errors).toEqual([]);
  });
});

describe('sitePages', () => {
  const pages = sitePages([
    { event: event(), schedule: [], speakers: undefined },
    { event: event({ year: 2026 }), speakers: [] },
  ] as unknown as Conference[]);

  it('lists the main pages and every year, each ending in a slash', () => {
    expect(pages).toEqual(
      expect.arrayContaining([
        '/',
        '/about/',
        '/members/',
        '/conference/',
        '/sponsor/',
        '/privacy/',
        '/code-of-conduct/',
        '/conference/2027/',
        '/conference/2026/',
      ])
    );
    expect(pages.every((page) => page.endsWith('/'))).toBe(true);
    expect(new Set(pages).size).toBe(pages.length);
  });

  it('lists a schedule or speakers page only for a year that has one', () => {
    expect(pages).toContain('/conference/2027/schedule/');
    expect(pages).not.toContain('/conference/2027/speakers/');
    expect(pages).toContain('/conference/2026/speakers/');
    expect(pages).not.toContain('/conference/2026/schedule/');
  });

  it('has no forwarding pages or parts of pages', () => {
    expect(pages).not.toContain('/register/');
    expect(pages.some((page) => page.includes('#'))).toBe(false);
  });
});

describe('what GitHub Pages needs in public/', () => {
  it('has the domain of settings.siteUrl in CNAME, so the site keeps its address', () => {
    expect(readFileSync('public/CNAME', 'utf8').trim()).toBe(
      new URL(settings.siteUrl).hostname
    );
  });

  it('has .nojekyll, so the _next folder is published', () => {
    expect(existsSync('public/.nojekyll')).toBe(true);
  });
});
