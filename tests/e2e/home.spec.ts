// The homepage: what leads it before, on and after the conference day, and
// the sections below. The built page holds the state from build time, so each
// test sets the browser's clock and checks that the page follows it.
//
// Everything expected here is worked out from content/, with the same helpers
// the page uses. Opening registration, adding a schedule, archive or sponsors,
// or moving to a new year needs no change in this file.
import { statSync } from 'node:fs';
import path from 'node:path';

import { expect, test, type Page } from '@playwright/test';

import clubs from '../../content/clubs';
import settings from '../../content/settings';
import { getConferencePhase } from '../../src/lib/conference-phase';
import { formatDate } from '../../src/lib/dates';
import { finishedConferences } from '../../src/lib/conference';
import { highlightsOf, recordedTalksYear } from '../../src/lib/home';
import { mailto } from '../../src/lib/mailto';
import { conferenceRoute, routes, scheduleRoute } from '../../src/lib/routes';
import { listInWords, numberInWords } from '../../src/lib/words';
import { newTab } from '../new-tab';
import { conferences, currentConference, emailSubjects } from './content';
import {
  comeBackAt,
  doubleTheText,
  expectTakenOver,
  h1,
  hero,
  isPhone,
  middayAfter,
  open,
  ownWords,
  shortTargets,
  sidewaysScroll,
} from './helpers';

const { event, schedule, archive } = currentConference;
const { year, registration, abstracts } = event;
const registrationIsOpen = registration.status === 'open';

const UPCOMING = 'Ontario’s student sports analytics conference';
const LIVE = `OUSAC ${year} is today`;
const PAST = `Thanks for coming to OUSAC ${year}`;
const DATE_COMING = `OUSAC ${year} is coming`;
const headings = {
  tba: DATE_COMING,
  upcoming: UPCOMING,
  live: LIVE,
  past: PAST,
};

// When the site in out/ was built: the state written into the page was
// decided then.
const builtAt = statSync(path.join(__dirname, '../../out/index.html')).mtime;
const builtHeading = headings[getConferencePhase(event.date, builtAt)];

/** The years that are over at `now`, oldest first, as the page names them. */
const yearsOver = (now: Date) =>
  finishedConferences(
    conferences,
    settings.currentYear,
    getConferencePhase(event.date, now) === 'past'
  )
    .map((conference) => conference.event.year)
    .reverse();

/** The moment the conference day starts in Toronto. */
function startOfTheDay(): Date {
  // Midnight in Toronto is 04:00 or 05:00 UTC, depending on the season.
  const early = new Date(`${event.date}T04:00:00Z`);
  return getConferencePhase(event.date, early) === 'live'
    ? early
    : new Date(`${event.date}T05:00:00Z`);
}

const MINUTE = 60_000;

const states = [
  {
    name: 'the day before',
    now: () => middayAfter(event.date!, -1),
    heading: UPCOMING,
  },
  { name: 'on the day', now: () => middayAfter(event.date!, 0), heading: LIVE },
  {
    name: 'the day after',
    now: () => middayAfter(event.date!, 1),
    heading: PAST,
  },
];

const PHONE_SIZES = [
  { width: 430, height: 932 },
  { width: 390, height: 844 },
  { width: 320, height: 700 },
];

/** Opens the homepage at `now`. Returns the errors the browser reports. */
const openHomeAt = (page: Page, now: Date) => open(page, routes.home, now);

/** How far the page jumped while loading (0.1 or more is a poor score). */
const layoutShift = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let total = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            total += (entry as PerformanceEntry & { value: number }).value;
          }
        }).observe({ type: 'layout-shift', buffered: true });
        // Give the last shift time to be reported.
        setTimeout(() => resolve(total), 500);
      })
  );

test.describe('with the conference date announced', () => {
  test.skip(!event.date, `OUSAC ${year} has no date yet.`);

  for (const { name, now, heading } of states) {
    test(`${name}: one h1, "${heading}", and no errors`, async ({ page }) => {
      const errors = await openHomeAt(page, now());

      await expect(h1(page)).toHaveText(heading);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('main')).toHaveCount(1);
      await page.waitForLoadState('networkidle');
      expect(errors).toEqual([]);
    });

    test(`${name}: nothing scrolls sideways at 320px`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 700 });
      await openHomeAt(page, now());
      await expect(h1(page)).toHaveText(heading);

      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
    });

    test(`${name}: nothing scrolls sideways at 320px with 200% text`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 700 });
      await doubleTheText(page);
      await openHomeAt(page, now());
      await expect(h1(page)).toHaveText(heading);

      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
    });

    // Between phone and tablet widths the hero text must not drift inwards.
    for (const width of [600, 744]) {
      test(`${name}: the hero text lines up with the logo at ${width}px`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 900 });
        await openHomeAt(page, now());
        await expect(h1(page)).toHaveText(heading);

        const logo = await page.locator('header img').boundingBox();
        const title = await h1(page).boundingBox();
        expect(Math.abs(title!.x - logo!.x)).toBeLessThanOrEqual(1);
      });
    }

    // The site is not rebuilt on a schedule, so on most days the built page
    // holds an older state and the hero changes after loading. On phones the
    // hero fills the first screen so the rest of the page does not jump, and
    // the court shows in any room under the words.
    for (const size of PHONE_SIZES) {
      test(`${name}: the page hardly jumps on a ${size.width}px phone`, async ({
        page,
      }) => {
        test.skip(!isPhone(), 'Phone sizes run once, in the phone project.');
        await page.setViewportSize(size);
        await openHomeAt(page, now());
        await expect(h1(page)).toHaveText(heading);

        expect(await layoutShift(page)).toBeLessThan(0.1);
      });

      test(`${name}: the court fills the room under the hero text on a ${size.width}px phone`, async ({
        page,
      }) => {
        test.skip(!isPhone(), 'Phone sizes run once, in the phone project.');
        await page.setViewportSize(size);
        await openHomeAt(page, now());
        await expect(h1(page)).toHaveText(heading);

        // How much plain blue is left between the words and the court, and
        // under the court.
        const { above, below } = await hero(page).evaluate((section) => {
          const court = section.querySelector('svg')!.getBoundingClientRect();
          const words = [...section.querySelectorAll('h1, p, a')].map(
            (part) => part.getBoundingClientRect().bottom
          );
          return {
            above: court.top - Math.max(...words),
            below: section.getBoundingClientRect().bottom - court.bottom,
          };
        });
        expect(above).toBeLessThanOrEqual(80);
        expect(Math.abs(below)).toBeLessThanOrEqual(1);
      });
    }
  }

  test('before the conference the hero gives the date, place and registration status', async ({
    page,
  }) => {
    await openHomeAt(page, middayAfter(event.date!, -1));
    const links = hero(page).getByRole('link');
    const details = hero(page).getByRole('link', {
      name: 'See conference details',
    });

    await expect(hero(page)).toContainText(formatDate(event.date!));
    if (event.city) {
      await expect(hero(page)).toContainText(`${event.city}, Ontario`);
    }
    const abstractsAreOpen = abstracts.status === 'open';
    // While both forms are open, "Present your research" leads to that page.
    if (!(registrationIsOpen && abstractsAreOpen)) {
      await expect(details).toHaveAttribute('href', conferenceRoute(year));
    }
    if (abstractsAreOpen) {
      await expect(
        hero(page).getByRole('link', { name: 'Present your research' })
      ).toHaveAttribute('href', `${conferenceRoute(year)}#present`);
    }

    if (registrationIsOpen) {
      await expect(links.first()).toHaveText(newTab('Register'));
      await expect(links.first()).toHaveAttribute('href', registration.url!);
      await expect(links).toHaveCount(2);
      return;
    }

    await expect(hero(page)).toContainText(
      registration.status === 'closed'
        ? 'Registration is closed.'
        : 'Registration has not opened yet.'
    );
    if (abstractsAreOpen) {
      await expect(links).toHaveCount(2);
      return;
    }
    const talksYear = recordedTalksYear(conferences, year);
    if (talksYear) {
      await expect(
        hero(page).getByRole('link', { name: `Watch the ${talksYear} talks` })
      ).toHaveAttribute('href', `${conferenceRoute(talksYear)}#highlights`);
    }
    await expect(links).toHaveCount(talksYear ? 2 : 1);
  });

  test('on the day nothing on the page is only true before the day', async ({
    page,
  }) => {
    // The page switches by itself, so this must hold with content nobody
    // has touched since before the conference.
    await openHomeAt(page, middayAfter(event.date!, 0));
    const main = page.locator('main');

    await expect(h1(page)).toHaveText(LIVE);
    for (const outOfDate of [
      /not opened yet/i,
      /not open yet/i,
      /register by/i,
      /closer to the day/i,
      /not announced yet/i,
      /will be announced/i,
      /is coming/i,
      /upcoming/i,
      /save the date/i,
      /thanks for coming/i,
    ]) {
      expect(await ownWords(main)).not.toMatch(outOfDate);
    }
    // The current year is not among the finished ones yet.
    const over = yearsOver(middayAfter(event.date!, 0));
    if (over.length > 0) {
      await expect(main).toContainText(
        `Look back at OUSAC ${listInWords(over)}.`
      );
    }
    await expect(
      hero(page).getByRole('link', { name: newTab('Register'), exact: true })
    ).toHaveCount(0);
  });

  test('on the day the hero links to the schedule, or to the details until there is one', async ({
    page,
  }) => {
    await openHomeAt(page, middayAfter(event.date!, 0));

    await expect(hero(page).getByRole('link')).toHaveCount(1);
    await expect(
      hero(page).getByRole('link', {
        name: schedule ? 'See today’s schedule' : 'See conference details',
      })
    ).toHaveAttribute(
      'href',
      schedule ? scheduleRoute(year) : conferenceRoute(year)
    );
  });

  // The header sits above the hero, so the hero must leave room for it or
  // its last line is cut off by the bottom of the screen.
  for (const size of PHONE_SIZES) {
    test(`on the day the hero button is fully on screen on a ${size.width}px phone`, async ({
      page,
    }) => {
      test.skip(!isPhone(), 'Phone sizes run once, in the phone project.');
      await page.setViewportSize(size);
      await openHomeAt(page, middayAfter(event.date!, 0));
      await expect(h1(page)).toHaveText(LIVE);

      const button = await hero(page).getByRole('link').last().boundingBox();
      expect(button!.y + button!.height).toBeLessThanOrEqual(size.height);
    });
  }

  test('after the conference the hero only offers highlights that exist', async ({
    page,
  }) => {
    await openHomeAt(page, middayAfter(event.date!, 1));
    const { hasRecordings, hasPhotos } = highlightsOf(archive);

    if (hasRecordings || hasPhotos) {
      await expect(
        hero(page).getByRole('link', { name: `See OUSAC ${year} highlights` })
      ).toHaveAttribute('href', `${conferenceRoute(year)}#highlights`);
    } else {
      await expect(hero(page)).toContainText(
        'Recordings and photos will be posted here soon.'
      );
      await expect(
        hero(page).getByRole('link', { name: 'Browse past conferences' })
      ).toHaveAttribute('href', routes.past);
    }
    await expect(
      hero(page).getByRole('link', { name: 'Get news about next year' })
    ).toHaveAttribute('href', settings.socials.instagram);
  });

  // The state follows Toronto's date, not the visitor's. At midday in Toronto
  // it is already the next day in Tokyo; just after midnight in Toronto it is
  // still the evening before in Vancouver.
  for (const timezoneId of ['Asia/Tokyo', 'America/Vancouver']) {
    test.describe(`for a visitor in ${timezoneId}`, () => {
      test.use({ timezoneId });

      test('the conference is today all through the Toronto day', async ({
        page,
      }) => {
        await openHomeAt(page, middayAfter(event.date!, 0));
        await expect(h1(page)).toHaveText(LIVE);
        await expect(page.locator('h1')).toHaveCount(1);
      });

      test('the conference is over once the day ends in Toronto', async ({
        page,
      }) => {
        await openHomeAt(page, middayAfter(event.date!, 1));
        await expect(h1(page)).toHaveText(PAST);
        await expect(page.locator('h1')).toHaveCount(1);
      });

      test('the day changes at midnight in Toronto', async ({ page }) => {
        const midnight = startOfTheDay().getTime();

        await openHomeAt(page, new Date(midnight - MINUTE));
        await expect(h1(page)).toHaveText(UPCOMING);

        await openHomeAt(page, new Date(midnight + MINUTE));
        await expect(h1(page)).toHaveText(LIVE);
      });
    });
  }

  test('a page left open overnight updates when its tab is shown again', async ({
    page,
  }) => {
    await openHomeAt(page, middayAfter(event.date!, -1));
    await expect(h1(page)).toHaveText(UPCOMING);

    await comeBackAt(page, middayAfter(event.date!, 0));

    await expect(h1(page)).toHaveText(LIVE);
    await expect(page.locator('h1')).toHaveCount(1);
  });

  test('a page kept on screen through midnight updates within a minute', async ({
    page,
  }) => {
    // Half a minute before the conference day starts in Toronto.
    await page.clock.install({
      time: new Date(startOfTheDay().getTime() - MINUTE / 2),
    });
    await page.goto(routes.home);
    await expectTakenOver(h1(page));
    await expect(h1(page)).toHaveText(UPCOMING);

    await page.clock.fastForward(2 * MINUTE);

    await expect(h1(page)).toHaveText(LIVE);
    await expect(page.locator('h1')).toHaveCount(1);
  });

  test('focus moves to the new heading when the state change removes the focused button', async ({
    page,
  }) => {
    await openHomeAt(page, middayAfter(event.date!, -1));
    await hero(page).getByRole('link').first().focus();

    await comeBackAt(page, middayAfter(event.date!, 0));

    await expect(h1(page)).toHaveText(LIVE);
    await expect(h1(page)).toBeFocused();
  });

  // "Every conference so far" changes the day after the conference and has
  // no h1 of its own: focus goes to its heading, not back to the top.
  test('focus moves to the section heading when "Every conference so far" changes', async ({
    page,
  }) => {
    test.skip(
      yearsOver(middayAfter(event.date!, 0)).length === 0,
      'No conference is over.'
    );
    await openHomeAt(page, middayAfter(event.date!, 0));
    const browse = page
      .locator('main')
      .getByRole('link', { name: 'Browse past conferences' })
      .last();
    await browse.focus();

    await comeBackAt(page, middayAfter(event.date!, 1));

    await expect(h1(page)).toHaveText(PAST);
    await expect(
      page.getByRole('heading', { level: 2, name: 'Every conference so far' })
    ).toBeFocused();
  });

  // Before and on the day that section says the same thing, so it is left
  // alone: focus and scroll position stay put.
  test('focus stays on a button whose section does not change', async ({
    page,
  }) => {
    test.skip(
      yearsOver(middayAfter(event.date!, 0)).length === 0,
      'No conference is over.'
    );
    await openHomeAt(page, middayAfter(event.date!, -1));
    const browse = page
      .locator('main')
      .getByRole('link', { name: 'Browse past conferences' })
      .last();
    await browse.focus();
    await browse.evaluate((link) => link.setAttribute('data-kept', 'yes'));

    await comeBackAt(page, middayAfter(event.date!, 0));

    await expect(h1(page)).toHaveText(LIVE);
    await expect(browse).toBeFocused();
    // The very same button, not a new copy of it.
    await expect(browse).toHaveAttribute('data-kept', 'yes');
  });

  test('focus stays where it is when it is outside the part that changes', async ({
    page,
  }) => {
    await openHomeAt(page, middayAfter(event.date!, -1));
    const findYourClub = page
      .locator('main')
      .getByRole('link', { name: 'Find your club' });
    await findYourClub.focus();

    await comeBackAt(page, middayAfter(event.date!, 0));

    await expect(h1(page)).toHaveText(LIVE);
    await expect(findYourClub).toBeFocused();
  });
});

// The sentence on the homepage and the list it links to follow the date
// together, with no rebuild.
for (const days of [-1, 1]) {
  test(`${days < 0 ? 'before' : 'after'} the conference, "Look back at" names the years listed under Past conferences`, async ({
    page,
  }) => {
    test.skip(!event.date, `OUSAC ${year} has no date yet.`);
    const over = yearsOver(middayAfter(event.date!, days));
    test.skip(over.length === 0, 'No conference is over yet.');

    await openHomeAt(page, middayAfter(event.date!, days));
    await expect(page.locator('main')).toContainText(
      `Look back at OUSAC ${listInWords(over)}.`
    );
    await expect(page.locator('main').getByText('Look back at')).toHaveCount(1);

    await page.goto(routes.conferences);
    await expectTakenOver(h1(page));
    await expect(
      page.locator('#past').getByRole('heading', { level: 3 })
    ).toHaveText([...over].reverse().map((value) => `OUSAC ${value}`));
  });
}

test('with no date announced the hero says the date is coming', async ({
  page,
}) => {
  test.skip(Boolean(event.date), `OUSAC ${year} has a date.`);
  await openHomeAt(page, new Date());

  await expect(h1(page)).toHaveText(DATE_COMING);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(hero(page)).toContainText(
    'The date has not been announced yet.'
  );
  await expect(
    hero(page).getByRole('link', { name: 'Follow for news' })
  ).toHaveAttribute('href', settings.socials.instagram);
});

/** Every club has its card, linked to the club, in the order written. */
async function expectClubs(page: Page) {
  const cards = page.locator('#clubs').getByRole('listitem');
  await expect(cards).toHaveCount(clubs.length);
  for (const [index, club] of clubs.entries()) {
    await expect(cards.nth(index).getByRole('heading')).toHaveText(club.name);
    await expect(cards.nth(index).getByRole('link')).toHaveAttribute(
      'href',
      club.url
    );
  }
}

test('the sections below the hero follow the content', async ({ page }) => {
  await openHomeAt(page, new Date());
  const main = page.locator('main');

  await expect(
    main.getByRole('heading', {
      level: 2,
      name: `We’re a coalition of ${numberInWords(clubs.length)} university clubs`,
    })
  ).toBeVisible();
  await expect(
    main.getByRole('link', { name: 'Find your club' })
  ).toHaveAttribute('href', '#clubs');
  await expect(main).toContainText(
    `The ${settings.name} (${settings.shortName}) runs a yearly student conference.`
  );

  await expect(
    main.getByRole('heading', { level: 2, name: 'What the clubs do together' })
  ).toBeVisible();
  for (const name of [
    'Team up for competitions',
    'Share what we learn',
    'Hear from professionals',
    'Present research',
  ]) {
    await expect(main.getByRole('heading', { level: 3, name })).toBeVisible();
  }
  await expect(main).toContainText(
    'Find teammates for events run by member clubs and outside organizations, such as the MLSE and Canada Basketball data challenges or the Big Data Bowl.'
  );

  const clubSection = page.locator('#clubs');
  await expect(
    clubSection.getByRole('heading', { level: 2, name: 'Find your club' })
  ).toBeVisible();
  await expectClubs(page);
  await expect(clubSection).toContainText('Is your university missing?');
  await expect(
    clubSection.getByRole('link', {
      name: 'Bring your club into the coalition',
    })
  ).toHaveAttribute('href', mailto(settings.email, emailSubjects.clubs));

  // Only years that are over are named.
  const lookBack = main.getByRole('heading', {
    level: 2,
    name: 'Every conference so far',
  });
  const over = yearsOver(new Date());
  if (over.length > 0) {
    await expect(lookBack).toBeVisible();
    await expect(main).toContainText(
      `Look back at OUSAC ${listInWords(over)}.`
    );
    // Its photo is left out once no year's archive.ts lists it.
    const photo = conferences
      .flatMap(({ archive }) => archive?.photos ?? [])
      .find(({ src }) => src === '/img/archive/2026/DSC05624.webp');
    const image = main
      .locator('section')
      .filter({
        has: page.getByRole('heading', { name: 'Every conference so far' }),
      })
      .getByRole('img');
    if (photo) await expect(image).toHaveAttribute('alt', photo.alt);
    else await expect(image).toHaveCount(0);
    // The hero can have this link too; the section's is the last one.
    await expect(
      main.getByRole('link', { name: 'Browse past conferences' }).last()
    ).toHaveAttribute('href', routes.past);
  } else {
    await expect(lookBack).toHaveCount(0);
  }

  const sponsorBand = main.getByRole('heading', {
    level: 2,
    name: /sponsors$/,
  });
  // A later year may be prepared early; its sponsors are not shown yet.
  const sponsored = conferences.find(
    ({ event, sponsors }) => sponsors && event.year <= settings.currentYear
  );
  if (sponsored?.sponsors) {
    const sponsorYear = sponsored.event.year;
    await expect(sponsorBand).toHaveText(`${sponsorYear} sponsors`);
    await expect(main).toContainText(
      `Thank you to our ${sponsorYear} sponsors.`
    );
    for (const sponsor of sponsored.sponsors) {
      await expect(
        main.getByRole('link', { name: newTab(sponsor.name), exact: true })
      ).toHaveAttribute('href', sponsor.url);
    }
    await expect(
      main.getByRole('link', { name: 'Become a sponsor' })
    ).toHaveAttribute('href', routes.sponsor);
  } else {
    await expect(sponsorBand).toHaveCount(0);
  }
});

test('every button and stand-alone link is at least 44px high', async ({
  page,
}) => {
  await openHomeAt(page, new Date());
  expect(await shortTargets(page)).toEqual([]);
});

test.describe('with JavaScript off', () => {
  test.use({ javaScriptEnabled: false });

  test('the page still has its h1, date and club list', async ({ page }) => {
    await page.goto(routes.home);

    // The state from the last build, whatever today's date is.
    await expect(h1(page)).toHaveText(builtHeading);
    await expect(page.locator('h1')).toHaveCount(1);
    if (builtHeading === UPCOMING || builtHeading === LIVE) {
      await expect(hero(page)).toContainText(formatDate(event.date!));
    }
    await expectClubs(page);
  });
});
