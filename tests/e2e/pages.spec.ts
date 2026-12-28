// The other pages: About, Clubs, Sponsor, the two policies, "not found" and
// the small pages that forward old addresses.
//
// Clubs, sponsors, links and the email address are read from content/, so
// editing those files needs no change here.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { expect, test, type Page } from '@playwright/test';

import clubs from '../../content/clubs';
import settings from '../../content/settings';
import { mailto } from '../../src/lib/mailto';
import { oldLinks } from '../../src/lib/old-links';
import { conferenceRoute, routes } from '../../src/lib/routes';
import { listInWords, numberInWords, withFullStop } from '../../src/lib/words';
import { conferences, emailSubjects } from './content';
import {
  accessibilityProblems,
  brokenHeadingWords,
  doubleTheText,
  expectTakenOver,
  h1,
  main,
  shortTargets,
  sidewaysScroll,
  stopForwarding,
} from './helpers';

const OUT = path.join(__dirname, '../../out');

const NOT_FOUND = '/no-such-page/';
const forwarding = oldLinks(conferences, settings.currentYear)[0];

const pages = [
  {
    name: 'About',
    address: routes.about,
    title: 'The hub of Ontario sports analytics',
  },
  {
    name: 'Clubs',
    address: routes.clubs,
    title: 'Built by students, for students',
  },
  { name: 'Sponsor', address: routes.sponsor, title: 'Sponsor OUSAC' },
  { name: 'Privacy', address: routes.privacy, title: 'Privacy policy' },
  {
    name: 'Code of conduct',
    address: routes.conduct,
    title: 'Code of conduct',
  },
  { name: 'Not found', address: NOT_FOUND, title: 'Page not found' },
  // Kept on screen for these checks; see stopForwarding.
  {
    name: 'A forwarding page',
    address: forwarding.from,
    title: 'This page has moved.',
  },
];

/** Opens a page and returns the errors the browser reports. */
async function open(page: Page, address: string) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    // A missing page is meant to answer 404.
    if (address === NOT_FOUND && message.text().includes('404')) return;
    errors.push(message.text());
  });
  await stopForwarding(page);
  await page.goto(address);
  await expectTakenOver(h1(page));
  return errors;
}

// The other pages are checked in accessibility.spec.ts, which follows the
// sitemap. Forwarding pages are not in it.
test('a forwarding page passes the accessibility checks', async ({ page }) => {
  await open(page, forwarding.from);
  expect(await accessibilityProblems(page)).toEqual([]);
});

test.describe('every page', () => {
  for (const { name, address, title } of pages) {
    test(`${name}: one h1, one main and no errors`, async ({ page }) => {
      const errors = await open(page, address);

      await expect(h1(page)).toHaveText(title);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('main')).toHaveCount(1);
      await page.waitForLoadState('networkidle');
      expect(errors).toEqual([]);
    });

    test(`${name}: every button and stand-alone link is at least 44px high`, async ({
      page,
    }) => {
      await open(page, address);
      expect(await shortTargets(page)).toEqual([]);
    });

    for (const { width, doubled } of [
      { width: 320, doubled: false },
      { width: 390, doubled: true },
      { width: 320, doubled: true },
    ]) {
      test(`${name}: fits ${width}px${doubled ? ' with 200% text' : ''} without splitting a heading word`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        if (doubled) await doubleTheText(page);
        await open(page, address);
        await expect(h1(page)).toHaveText(title);

        expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
        expect(await brokenHeadingWords(page)).toEqual([]);
      });
    }

    test(`${name}: nothing is smaller than 16px`, async ({ page }) => {
      await open(page, address);
      const small = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('body *')]
          .filter((element) =>
            [...element.childNodes].some(
              (node) => node.nodeType === 3 && node.textContent?.trim()
            )
          )
          .filter(
            (element) => parseFloat(getComputedStyle(element).fontSize) < 16
          )
          .map((element) => element.textContent)
      );
      expect(small).toEqual([]);
    });
  }
});

test('About keeps its vision and objectives, with real photos', async ({
  page,
}) => {
  await open(page, routes.about);

  await expect(main(page)).toContainText(
    'Established in 2024, the Ontario Universities Sports Analytics Coalition (OUSAC) is a consortium of sports analytics clubs from post-secondary institutions across Ontario.'
  );
  await expect(
    main(page).getByRole('heading', { level: 2, name: 'Our vision' })
  ).toBeVisible();
  await expect(main(page)).toContainText(
    'While we host a flagship conference annually, our commitment extends deep into supporting club-wide missions year-round.'
  );
  await expect(main(page)).toContainText(
    'Organizing this conference is one of the ways that we can fulfill our objectives, under our vision to jointly grow the quantitative analysis and applications of analytics to sports in the province.'
  );

  await expect(
    main(page).getByRole('heading', { level: 2, name: 'Strategic objectives' })
  ).toBeVisible();
  for (const [name, text] of [
    [
      'Collaborative projects',
      'Facilitate collaboration on projects and teams for hackathons and competitions.',
    ],
    [
      'Resource sharing',
      'Share resources for tutorials and workshops to enhance our breadth of data science applications to sport.',
    ],
    [
      'Expert seminars',
      'Attend seminars from respected members of the sports analytics community.',
    ],
    ['Research & conferences', 'Present research at and attend conferences.'],
  ]) {
    await expect(
      main(page).getByRole('heading', { level: 3, name, exact: true })
    ).toBeVisible();
    await expect(main(page)).toContainText(text);
  }

  // The decorative labels are gone.
  for (const label of ['Framework', 'Pioneering the Field']) {
    await expect(main(page)).not.toContainText(label);
  }

  // Every photo is one of ours, described as its year's archive.ts does.
  const described = new Map(
    conferences.flatMap(({ archive }) =>
      (archive?.photos ?? []).map(({ src, alt }) => [src, alt] as const)
    )
  );
  const photos = await main(page)
    .locator('img')
    .evaluateAll((images) =>
      images.map((image) => ({
        src: image.getAttribute('src'),
        alt: image.getAttribute('alt'),
        loaded: (image as HTMLImageElement).naturalWidth > 0,
      }))
    );
  for (const photo of photos) {
    expect(described.get(photo.src ?? '')).toBe(photo.alt);
  }
  // A photo taken out of its archive.ts is left off the page.
  if (photos.length === 0) return;
  await main(page).locator('img').last().scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      main(page)
        .locator('img')
        .evaluateAll((images) =>
          images.every((image) => (image as HTMLImageElement).naturalWidth > 0)
        )
    )
    .toBe(true);
});

test('About says who runs hackathons and competitions', async ({ page }) => {
  await open(page, routes.about);
  await expect(main(page)).toContainText(
    'Member clubs and outside organizations run hackathons and competitions. OUSAC helps students find them, form teams and present their work.'
  );
});

test('Clubs lists every member club and how to join', async ({ page }) => {
  await open(page, routes.clubs);

  await expect(main(page)).toContainText(
    'OUSAC is driven by a province-wide network of passionate analytics organizations. Meet the clubs shaping the future of sports data.'
  );
  const items = main(page).getByRole('listitem');
  await expect(items).toHaveCount(clubs.length);
  for (const [index, club] of clubs.entries()) {
    const item = items.nth(index);
    await expect(item.getByRole('link')).toHaveAttribute('href', club.url);
    await expect(item.getByRole('heading', { level: 3 })).toHaveText(club.name);
    await expect(item).toContainText(club.fullName);
    await expect(item).toContainText(club.university);
  }

  await expect(
    main(page).getByRole('heading', {
      level: 2,
      name: 'Want your university represented?',
    })
  ).toBeVisible();
  await expect(main(page)).toContainText(
    'We’re constantly expanding the coalition. Reach out to learn more about starting a chapter or onboarding your existing club.'
  );
  await expect(
    main(page).getByRole('link', { name: 'Get involved' })
  ).toHaveAttribute('href', mailto(settings.email, emailSubjects.clubs));
});

test('Sponsor gives the package, an email link and the sponsors by tier', async ({
  page,
}) => {
  await open(page, routes.sponsor);

  await expect(main(page)).toContainText(
    'Connect with the top analytics talent from Ontario’s leading universities.'
  );
  await expect(
    main(page).getByRole('link', { name: 'Read the sponsorship package' })
  ).toHaveAttribute('href', settings.sponsorPackageUrl);

  const emailLinks = main(page).locator('a[href^="mailto:"]');
  expect(await emailLinks.count()).toBeGreaterThan(0);
  for (const link of await emailLinks.all()) {
    await expect(link).toHaveAttribute(
      'href',
      mailto(settings.email, emailSubjects.sponsor)
    );
  }
  // The address is written out too, for visitors with no mail app set up.
  await expect(main(page)).toContainText(settings.email);

  // A later year may be prepared early; its sponsors are not shown yet.
  const sponsored = conferences.find(
    ({ event, sponsors }) => sponsors && event.year <= settings.currentYear
  );
  const section = page.locator('#sponsors');
  if (!sponsored?.sponsors) {
    await expect(section).toHaveCount(0);
    return;
  }
  await expect(section.getByRole('heading', { level: 2 })).toHaveText(
    `${sponsored.event.year} sponsors`
  );
  // Tiers in order of size, each with its own sponsors, in the order written.
  const tiers = ['Platinum', 'Gold', 'Silver', 'Bronze', 'In-Kind'].filter(
    (tier) => sponsored.sponsors!.some((sponsor) => sponsor.tier === tier)
  );
  await expect(section.getByRole('heading', { level: 3 })).toHaveText(tiers);
  // Their names are also written out, for readers that skip pictures.
  const names = tiers.flatMap((tier) =>
    sponsored
      .sponsors!.filter((sponsor) => sponsor.tier === tier)
      .map((sponsor) => sponsor.name)
  );
  await expect(section).toContainText(
    withFullStop(
      `Thank you to our ${sponsored.event.year} sponsors: ${listInWords(names)}`
    )
  );
  for (const [index, tier] of tiers.entries()) {
    const expected = sponsored.sponsors.filter(
      (sponsor) => sponsor.tier === tier
    );
    const logos = section.locator('ul').nth(index).getByRole('link');
    await expect(logos).toHaveCount(expected.length);
    for (const [position, sponsor] of expected.entries()) {
      await expect(logos.nth(position)).toHaveAttribute('href', sponsor.url);
      await expect(logos.nth(position).getByRole('img')).toHaveAttribute(
        'alt',
        sponsor.name
      );
    }
  }
});

test('Sponsor promises no audience numbers', async ({ page }) => {
  await open(page, routes.sponsor);
  // Sponsor names and years aside, the page states no figures.
  const text = await main(page).evaluate((element) => {
    const copy = element.cloneNode(true) as HTMLElement;
    for (const part of copy.querySelectorAll('#sponsors, a')) part.remove();
    return copy.textContent ?? '';
  });
  expect(text).not.toMatch(/\d/);
});

for (const { name, address, subject } of [
  {
    name: 'Clubs',
    address: routes.clubs,
    subject: emailSubjects.clubs,
  },
  {
    name: 'Privacy',
    address: routes.privacy,
    subject: emailSubjects.privacy,
  },
  // Someone may be reporting harm, so nothing is filled in for them.
  { name: 'Code of conduct', address: routes.conduct, subject: undefined },
]) {
  test(`${name} gives the email address as a link`, async ({ page }) => {
    await open(page, address);
    await expect(
      main(page).getByRole('link', { name: settings.email })
    ).toHaveAttribute('href', mailto(settings.email, subject));
  });
}

test.describe('a page that does not exist', () => {
  test('answers "not found" and links to the homepage and the conference', async ({
    page,
  }) => {
    const response = await page.goto(NOT_FOUND);
    expect(response?.status()).toBe(404);

    await expect(h1(page)).toHaveText('Page not found');
    await expect(
      main(page).getByRole('link', { name: 'Go to the homepage' })
    ).toHaveAttribute('href', routes.home);
    await expect(
      main(page).getByRole('link', {
        name: `See the OUSAC ${settings.currentYear} conference`,
      })
    ).toHaveAttribute('href', conferenceRoute(settings.currentYear));
  });

  test.describe('with JavaScript off', () => {
    test.use({ javaScriptEnabled: false });

    test('reads the same', async ({ page }) => {
      await page.goto(NOT_FOUND);
      await expect(h1(page)).toHaveText('Page not found');
      await expect(
        main(page).getByRole('link', { name: 'Go to the homepage' })
      ).toBeVisible();
    });
  });
});

test('About links to the clubs', async ({ page }) => {
  await open(page, routes.about);
  await expect(
    main(page).getByRole('link', {
      name: `Meet the ${numberInWords(clubs.length)} clubs`,
    })
  ).toHaveAttribute('href', routes.clubs);
});

/** Every file under `folder`. */
function filesIn(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(folder, entry.name);
    return entry.isDirectory() ? filesIn(file) : [file];
  });
}

test('the built site uses no pictures or code from the old design', () => {
  const leftovers = filesIn(OUT)
    .filter((file) => /\.(html|js|css|txt|xml|json)$/.test(file))
    .filter((file) =>
      /googleusercontent\.com|images\.unsplash\.com|picsum\.photos/.test(
        readFileSync(file, 'utf8')
      )
    )
    .map((file) => path.relative(OUT, file));
  expect(leftovers).toEqual([]);
});
