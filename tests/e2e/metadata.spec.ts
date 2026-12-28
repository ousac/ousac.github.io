// What search engines and link previews read from the built site in out/:
// titles, descriptions, share images, structured data, the sitemap and
// robots.txt. Everything expected here is worked out from content/, so
// adding a year or editing a summary needs no change in this file.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

import { expect, test } from '@playwright/test';

import clubs from '../../content/clubs';
import settings from '../../content/settings';
import { oldLinks } from '../../src/lib/old-links';
import {
  conferenceRoute,
  routes,
  scheduleRoute,
  speakersRoute,
} from '../../src/lib/routes';
import shareImageRecord from '../../src/lib/share-images.json';
import { checkShareImages, shareImagePath } from '../../src/lib/share-images';
import { conferences } from './content';

const out = path.join(__dirname, '../../out');
const site = settings.siteUrl.replace(/\/$/, '');

/** The built file for an address: '/about/' -> out/about/index.html */
const fileFor = (address: string) => path.join(out, address, 'index.html');
const htmlOf = (address: string) => readFileSync(fileFor(address), 'utf8');

/** Turns the few characters HTML writes as codes back into themselves. */
const decode = (text: string) =>
  text
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

/** What the page's <head> says. Each is undefined when the tag is not there. */
function headOf(address: string) {
  const html = htmlOf(address);
  const find = (pattern: RegExp) => {
    const match = html.match(pattern);
    return match ? decode(match[1]) : undefined;
  };
  const meta = (key: string) =>
    find(new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`));

  return {
    title: find(/<title>([^<]*)<\/title>/),
    canonical: find(/<link rel="canonical" href="([^"]*)"/),
    description: meta('description'),
    robots: meta('robots'),
    meta,
  };
}

/** Every address that has a built page, such as '/' and '/about/'. */
const builtPages = (readdirSync(out, { recursive: true }) as string[])
  .map((file) => file.split(path.sep).join('/'))
  .filter((file) => file === 'index.html' || file.endsWith('/index.html'))
  .map((file) => `/${file.slice(0, -'index.html'.length)}`)
  .sort();

const sitemapAddresses = [
  ...readFileSync(path.join(out, 'sitemap.xml'), 'utf8').matchAll(
    /<loc>([^<]*)<\/loc>/g
  ),
].map((match) => match[1]);

/** The sitemap's pages as addresses on this site: '/about/'. */
const listed = sitemapAddresses.map((url) => url.slice(site.length));

const forwarding = oldLinks(conferences, settings.currentYear).map(
  (link) => link.from
);

/** The conference year an address belongs to, if any. */
const yearOf = (address: string) =>
  conferences.find(({ event }) =>
    address.startsWith(conferenceRoute(event.year))
  )?.event.year;

// A year whose own share image is missing or out of date shows the general
// one until someone runs `npm run og`, so that never fails a test.
const { yearsUsingGeneral } = checkShareImages(
  settings,
  clubs.length,
  conferences,
  shareImageRecord,
  (publicPath) => existsSync(path.join(__dirname, '../../public', publicPath))
);

/** The share image of a page: its year's own when that can be used. */
const shareImageOf = (year?: number) =>
  shareImagePath(
    year !== undefined && !yearsUsingGeneral.includes(year) ? year : undefined
  );

/** The width and height written at the start of a PNG file. */
function pngSize(file: string) {
  const start = readFileSync(file).subarray(0, 24);
  expect(start.subarray(1, 4).toString('latin1'), file).toBe('PNG');
  return { width: start.readUInt32BE(16), height: start.readUInt32BE(20) };
}

/** Every block of structured data in a page, read as search engines do. */
const jsonLdOf = (address: string): Record<string, unknown>[] =>
  [
    ...htmlOf(address).matchAll(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g
    ),
  ].map((match) => JSON.parse(match[1]));

test.describe('The sitemap', () => {
  test('lists whole addresses on the live site, each ending in a slash', () => {
    expect(sitemapAddresses.length).toBeGreaterThan(0);
    for (const url of sitemapAddresses) {
      expect(url.startsWith(`${site}/`), url).toBe(true);
      expect(url.endsWith('/'), url).toBe(true);
    }
    expect(new Set(sitemapAddresses).size).toBe(sitemapAddresses.length);
  });

  test('says nothing about when pages changed, as every build would claim they all did', () => {
    const xml = readFileSync(path.join(out, 'sitemap.xml'), 'utf8');

    expect(xml).not.toMatch(/lastmod|changefreq|priority/);
  });

  test('has every page built from content/', () => {
    const expected = [
      routes.home,
      routes.about,
      routes.clubs,
      routes.conferences,
      routes.sponsor,
      routes.privacy,
      routes.conduct,
      ...conferences.flatMap(({ event, schedule, speakers }) => [
        conferenceRoute(event.year),
        ...(schedule ? [scheduleRoute(event.year)] : []),
        ...(speakers ? [speakersRoute(event.year)] : []),
      ]),
    ];

    expect([...listed].sort()).toEqual(expected.sort());
  });

  test('has every built page that search engines may list, and no other', () => {
    const mayBeListed = builtPages.filter(
      (address) =>
        !forwarding.includes(address) &&
        !headOf(address).robots?.includes('noindex')
    );

    expect([...listed].sort()).toEqual(mayBeListed);
  });

  test('has no forwarding page', () => {
    for (const address of forwarding) {
      expect(listed).not.toContain(address);
    }
  });
});

test.describe('Pages kept out of search results', () => {
  test('the "not found" page', () => {
    const html = readFileSync(path.join(out, '404.html'), 'utf8');

    expect(html).toMatch(/<meta name="robots" content="noindex[^"]*"/);
  });
});

test('A forwarding page has a link preview that leads to the new page', () => {
  for (const { from, to, label } of oldLinks(
    conferences,
    settings.currentYear
  )) {
    const { meta } = headOf(from);

    expect(meta('og:title'), from).toBe(`Go to ${label}`);
    expect(meta('twitter:title'), from).toBe(`Go to ${label}`);
    expect(meta('og:url'), from).toBe(`${site}${to.split('#')[0]}`);
    expect(meta('og:site_name'), from).toBe(settings.shortName);
    expect(meta('og:description'), from).toBe(headOf(routes.home).description);
    expect(meta('og:image'), from).toBe(`${site}${shareImageOf()}`);
    expect(meta('twitter:image'), from).toBe(`${site}${shareImageOf()}`);
    expect(meta('twitter:card'), from).toBe('summary_large_image');
  }
});

test.describe('Every page in the sitemap', () => {
  const heads = listed.map((address) => ({ address, ...headOf(address) }));

  test('has a title no other page has', () => {
    const titles = heads.map(({ title }) => title);

    for (const { address, title } of heads) {
      expect(title, address).toMatch(/\S/);
      expect(title, address).toContain(settings.shortName);
    }
    expect(new Set(titles).size).toBe(titles.length);
  });

  test('has a description no other page has, 50 to 160 characters long', () => {
    const descriptions = heads.map(({ description }) => description);

    for (const { address, description } of heads) {
      expect(description, address).toBeDefined();
      expect(
        description!.length,
        `${address}: ${description}`
      ).toBeGreaterThanOrEqual(50);
      expect(
        description!.length,
        `${address}: ${description}`
      ).toBeLessThanOrEqual(160);
    }
    expect(new Set(descriptions).size).toBe(descriptions.length);
  });

  test('says nothing in its title or description that the date can make untrue', () => {
    // The pages change with the date without being rebuilt, and these words
    // do not. OUSAC is the coalition: it runs no hackathons or competitions.
    const untrueLater =
      /upcoming|\bnext\b|\bsoon\b|register now|save the date|premier|hackathon|competition/i;

    // The homepage and each year are described in the words of content/,
    // which may say what the student writing them likes.
    const fromContent = [
      routes.home,
      ...conferences.map(({ event }) => conferenceRoute(event.year)),
    ];

    for (const { address, title, description, meta } of heads) {
      for (const words of [
        title,
        meta('og:title'),
        meta('og:image:alt'),
        ...(fromContent.includes(address)
          ? []
          : [description, meta('og:description')]),
      ]) {
        expect(words, address).not.toMatch(untrueLater);
      }
    }
  });

  test('names its own address as the real one', () => {
    for (const { address, canonical, meta } of heads) {
      expect(canonical, address).toBe(`${site}${address}`);
      expect(meta('og:url'), address).toBe(`${site}${address}`);
    }
  });

  test('has what a link preview shows: title, description and site name', () => {
    for (const { address, title, description, meta } of heads) {
      expect(meta('og:title'), address).toBe(title);
      expect(meta('og:description'), address).toBe(description);
      expect(meta('og:site_name'), address).toBe(settings.shortName);
      expect(meta('twitter:card'), address).toBe('summary_large_image');
      expect(meta('twitter:title'), address).toBe(title);
    }
  });

  test('has a share image that exists, 1200 by 630 and not heavy', () => {
    for (const { address, meta } of heads) {
      const image = meta('og:image');
      expect(image, address).toMatch(new RegExp(`^${site}/img/og/.+\\.png$`));
      expect(meta('twitter:image'), address).toBe(image);
      expect(meta('og:image:alt'), address).toMatch(/\S/);

      const file = path.join(out, image!.slice(site.length));
      expect(pngSize(file), image).toEqual({ width: 1200, height: 630 });
      expect(meta('og:image:width'), address).toBe('1200');
      expect(meta('og:image:height'), address).toBe('630');
      expect(statSync(file).size, image).toBeLessThanOrEqual(500_000);
    }
  });

  test("uses its conference year's share image, or the general one", () => {
    for (const { address, meta } of heads) {
      expect(meta('og:image'), address).toBe(
        `${site}${shareImageOf(yearOf(address))}`
      );
    }
  });

  test('describes the homepage as content/settings.ts does, whole if there is room', () => {
    const written = settings.description.trim();
    const { description } = headOf(routes.home);

    if (written.length <= 160) expect(description).toBe(written);
    // Longer text loses its end: whole sentences, or words and then "…".
    else {
      const start = description!.replace(/…$/, '');
      expect(written.startsWith(start), description).toBe(true);
    }
  });

  for (const { event, schedule, speakers } of conferences) {
    const name = `${settings.shortName} ${event.year}`;

    test(`names the ${event.year} pages by the conference, with no site name after`, () => {
      expect(headOf(conferenceRoute(event.year)).title).toBe(
        `${name} sports analytics conference`
      );
      if (schedule) {
        expect(headOf(scheduleRoute(event.year)).title).toBe(
          `${name} schedule`
        );
      }
      if (speakers) {
        expect(headOf(speakersRoute(event.year)).title).toBe(
          `${name} speakers`
        );
      }
    });
  }

  test('says "sports analytics" in the titles people search for', () => {
    for (const address of [routes.about, routes.clubs, routes.conferences]) {
      expect(headOf(address).title, address).toMatch(/sports analytics/i);
    }
  });

  test('has no keywords tag', () => {
    for (const { meta, address } of heads) {
      expect(meta('keywords'), address).toBeUndefined();
    }
  });
});

test.describe('Structured data', () => {
  /** Every value in the data, with the name it is filed under. */
  function* valuesIn(
    data: unknown,
    key = ''
  ): Generator<{ key: string; value: string }> {
    if (typeof data === 'string') yield { key, value: data };
    else if (Array.isArray(data)) {
      for (const entry of data) yield* valuesIn(entry, key);
    } else if (typeof data === 'object' && data !== null) {
      for (const [name, value] of Object.entries(data)) {
        yield* valuesIn(value, name);
      }
    }
  }

  test('reads as valid data on every built page, with whole web addresses', () => {
    const linkKeys = ['url', 'logo', 'image', 'sameAs', '@id'];
    let blocks = 0;

    for (const address of builtPages) {
      // JSON.parse inside jsonLdOf fails the test if a block is broken.
      for (const block of jsonLdOf(address)) {
        blocks += 1;
        expect(block['@context'], address).toBe('https://schema.org');

        for (const { key, value } of valuesIn(block)) {
          if (!linkKeys.includes(key)) continue;
          expect(value, `${address} ${key}`).toMatch(/^https?:\/\//);
          // A page on this site ends in a slash; a file does not.
          const isOurPage =
            value.startsWith(site) && !/\.[a-z0-9]+$/.test(value);
          if (isOurPage) expect(value, `${address} ${key}`).toMatch(/\/$/);
        }
      }
    }
    expect(blocks).toBeGreaterThan(0);
  });

  test('the homepage describes the coalition and names the site', () => {
    const blocks = jsonLdOf(routes.home);

    expect(blocks).toHaveLength(2);
    expect(blocks[1]).toMatchObject({
      '@type': 'WebSite',
      name: settings.shortName,
      alternateName: settings.name,
      url: `${site}/`,
    });
    expect(blocks[0]).toMatchObject({
      '@type': 'Organization',
      name: settings.name,
      alternateName: settings.shortName,
      url: `${site}/`,
      description: settings.description.trim(),
      email: settings.email,
      sameAs: Object.values(settings.socials),
    });
    // The logo is a real file in the built site.
    const logo = String(blocks[0].logo);
    expect(statSync(path.join(out, logo.slice(site.length))).isFile()).toBe(
      true
    );
  });

  for (const { event, speakers } of conferences) {
    const { year, date, city, venue } = event;
    const hasPlace = Boolean(venue ?? city);

    test(`the ${year} page ${date && hasPlace ? 'describes the event as content/ does' : 'has no event data, as its date or place is not known'}`, () => {
      const blocks = jsonLdOf(conferenceRoute(year));

      if (!date || !hasPlace) {
        expect(blocks).toEqual([]);
        return;
      }
      expect(blocks).toHaveLength(1);
      const [data] = blocks;
      const location = data.location as Record<string, unknown>;
      const address = location.address as Record<string, unknown>;

      expect(data).toMatchObject({
        '@type': 'Event',
        name: `OUSAC ${year}`,
        description: event.summary,
        url: `${site}${conferenceRoute(year)}`,
        image: `${site}${shareImageOf(year)}`,
      });
      expect(String(data.startDate).slice(0, 10)).toBe(date);
      expect(String(data.endDate).slice(0, 10)).toBe(date);
      expect(location.name).toBe(venue?.name);
      expect(address.streetAddress).toBe(venue?.streetAddress);
      expect(address.addressLocality).toBe(city);

      // Nothing the content does not say.
      expect(data).not.toHaveProperty('eventStatus');
      expect(JSON.stringify(data)).not.toMatch(/"\w*(price|rating)\w*":/i);
      expect((data.performer as unknown[] | undefined)?.length).toBe(
        speakers?.length
      );
      const { status, url } = event.registration;
      expect((data.offers as { url?: string } | undefined)?.url).toBe(
        status === 'open' ? url : undefined
      );
    });
  }

  test('pages that are not the homepage or a conference year have none', () => {
    const withData = [
      routes.home,
      ...conferences.map(({ event }) => conferenceRoute(event.year)),
    ];

    for (const address of builtPages) {
      if (withData.includes(address)) continue;
      expect(jsonLdOf(address), address).toEqual([]);
    }
  });
});

test.describe('robots.txt and icons', () => {
  test('robots.txt lets every crawler in and names the sitemap', async ({
    request,
  }) => {
    const text = await (await request.get('/robots.txt')).text();

    expect(text).toMatch(/^User-Agent: \*$/m);
    expect(text).toMatch(/^Allow: \/$/m);
    expect(text).not.toMatch(/Disallow/i);
    expect(text).toContain(`Sitemap: ${site}/sitemap.xml`);
  });

  test('there is no llms.txt', async ({ request }) => {
    expect((await request.get('/llms.txt')).status()).toBe(404);
  });

  test('the browser tab icon and the iPhone home screen icon are real square pictures', async ({
    request,
  }) => {
    const html = htmlOf(routes.home);

    for (const [rel, smallest] of [
      ['icon', 48],
      ['apple-touch-icon', 180],
    ] as const) {
      const href = html.match(
        new RegExp(`<link rel="${rel}" href="([^"]*)"`)
      )?.[1];
      expect(href, rel).toBeDefined();

      const response = await request.get(decode(href!));
      expect(response.status(), href).toBe(200);
      expect(response.headers()['content-type'], href).toContain('image/png');

      const file = path.join(out, decode(href!).split('?')[0]);
      const { width, height } = pngSize(file);
      expect(width, href).toBe(height);
      expect(width, href).toBeGreaterThanOrEqual(smallest);
    }
  });
});
