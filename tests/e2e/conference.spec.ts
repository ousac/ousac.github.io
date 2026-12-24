// The conference pages: the list of every year, one page per year, and each
// year's schedule and speakers.
//
// Everything expected here is worked out from content/ and the clock, with the
// same helpers the pages use. Opening registration, adding speakers, a
// schedule or an archive to a year, or adding a new year folder needs no
// change in this file.
import { existsSync } from 'node:fs';
import path from 'node:path';

import { expect, test, type Locator, type Page } from '@playwright/test';

import settings from '../../content/settings';
import {
  abstractTermsFor,
  dayOverview,
  finishedConferences,
  newestWith,
  playlistEmbedUrl,
  playlistUrl,
} from '../../src/lib/conference';
import { getConferencePhase } from '../../src/lib/conference-phase';
import type { Conference, Speaker, Venue } from '../../src/lib/content/schema';
import { formatDate, formatTime } from '../../src/lib/dates';
import { highlightsOf } from '../../src/lib/home';
import {
  conferenceRoute,
  routes,
  scheduleRoute,
  speakersRoute,
} from '../../src/lib/routes';
import { newTab } from '../new-tab';
import { conferences, currentConference } from './content';
import {
  accessibilityProblems,
  brokenHeadingWords,
  comeBackAt,
  doubleTheText,
  expectTakenOver,
  h1,
  hero,
  isPhone,
  main,
  middayAfter,
  open,
  ownWords,
  shortTargets,
  sidewaysScroll,
  movingParts,
} from './helpers';

const { currentYear } = settings;
// Years before the current one are over: their pages never change.
const pastConferences = conferences.filter(
  ({ event }) => event.year < currentYear
);
// The current year, and any later year that already has a folder, follow the
// date: their pages change on the conference day and again the day after.
const datedConferences = conferences.filter(
  ({ event }) => event.year >= currentYear
);
const withSchedule = conferences.filter(({ schedule }) => schedule);
const withSpeakers = conferences.filter(({ speakers }) => speakers);

const nameOf = (speaker: Speaker) => `${speaker.firstName} ${speaker.lastName}`;

/** The link goes to `address`, or is not on the page when there is none. */
async function expectLink(link: Locator, address: string | false | undefined) {
  if (address) await expect(link).toHaveAttribute('href', address);
  else await expect(link).toHaveCount(0);
}

/** The states a dated year's page goes through, as moments to open it at. */
function statesOf({ event }: Conference) {
  if (!event.date) return [{ name: 'with no date', now: undefined }];
  return [
    { name: 'the day before', now: middayAfter(event.date, -1) },
    { name: 'on the day', now: middayAfter(event.date, 0) },
    { name: 'the day after', now: middayAfter(event.date, 1) },
  ];
}

/** Every conference page, in each state it goes through. */
const everyPage: { name: string; address: string; now?: Date }[] = [
  // The list of all conferences follows the current year's date too.
  ...statesOf(currentConference).map(({ name, now }) => ({
    name: `all conferences ${name}`,
    address: routes.conferences,
    now,
  })),
  ...pastConferences.map(({ event }) => ({
    name: `${event.year}`,
    address: conferenceRoute(event.year),
  })),
  ...datedConferences.flatMap((conference) =>
    statesOf(conference).map(({ name, now }) => ({
      name: `${conference.event.year} ${name}`,
      address: conferenceRoute(conference.event.year),
      now,
    }))
  ),
  ...withSchedule.map(({ event }) => ({
    name: `${event.year} schedule`,
    address: scheduleRoute(event.year),
  })),
  ...withSpeakers.map(({ event }) => ({
    name: `${event.year} speakers`,
    address: speakersRoute(event.year),
  })),
];

test.describe('every conference page', () => {
  for (const { name, address, now } of everyPage) {
    test(`${name}: one h1, one main and no errors`, async ({ page }) => {
      const errors = await open(page, address, now);

      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('main')).toHaveCount(1);
      await page.waitForLoadState('networkidle');
      expect(errors).toEqual([]);
    });

    test(`${name}: every button and stand-alone link is at least 44px high`, async ({
      page,
    }) => {
      await open(page, address, now);
      expect(await shortTargets(page)).toEqual([]);
    });

    test(`${name}: no section is only a heading`, async ({ page }) => {
      await open(page, address, now);
      const empty = await page.evaluate(() =>
        [...document.querySelectorAll('main section')]
          .filter((section) => {
            const headings = [...section.querySelectorAll('h1, h2')];
            let rest = section.textContent ?? '';
            for (const heading of headings) {
              rest = rest.replace(heading.textContent ?? '', '');
            }
            return (
              headings.length > 0 &&
              rest.trim() === '' &&
              !section.querySelector('img')
            );
          })
          .map((section) => section.textContent)
      );
      expect(empty).toEqual([]);
    });

    // Titles and people's names wrap between words, never inside one, and
    // nothing runs off the side, down to a small phone with large text.
    for (const { size, width, doubled } of [
      { size: 'at 320px', width: 320, doubled: false },
      { size: 'with 200% text', width: undefined, doubled: true },
      { size: 'at 320px with 200% text', width: 320, doubled: true },
    ]) {
      test(`${name}: nothing scrolls sideways or splits a heading word ${size}`, async ({
        page,
      }) => {
        if (width) await page.setViewportSize({ width, height: 700 });
        if (doubled) await doubleTheText(page);
        await open(page, address, now);
        expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
        expect(await brokenHeadingWords(page)).toEqual([]);
      });
    }
  }
});

// White and pale sections take turns, whatever parts a year has.
for (const { name, address, now } of everyPage) {
  if (!conferences.some(({ event }) => conferenceRoute(event.year) === address))
    continue;
  test(`${name}: no two sections in a row have the same background`, async ({
    page,
  }) => {
    await open(page, address, now);
    const tones = await main(page)
      .locator('section')
      .evaluateAll((sections) =>
        sections.map((section) => section.className.match(/tone-\w+/)?.[0])
      );
    expect(tones.length).toBeGreaterThan(1);
    expect(tones.filter((tone, index) => tone === tones[index + 1])).toEqual(
      []
    );
  });
}

/** Checks the list of all conferences, before or after the current year's day. */
async function expectAllConferences(page: Page, currentIsOver: boolean) {
  const finished = finishedConferences(conferences, currentYear, currentIsOver);
  // Still to come: the current year first, then any later folder.
  const coming = conferences
    .filter((conference) => !finished.includes(conference))
    .reverse();

  await expect(
    main(page).getByRole('link', { name: /^See OUSAC \d{4}$/ })
  ).toHaveText(
    [...coming, ...finished].map(({ event }) => `See OUSAC ${event.year}`)
  );

  const notAnnounced = 'The next conference has not been announced yet.';
  if (coming.length === 0) {
    await expect(main(page)).toContainText(notAnnounced);
    await expect(
      main(page).getByRole('link', { name: 'Get news on Instagram' })
    ).toHaveAttribute('href', settings.socials.instagram);
  } else {
    await expect(main(page)).not.toContainText(notAnnounced);
  }

  const past = page.locator('#past');
  if (finished.length === 0) {
    await expect(past).toHaveCount(0);
  } else {
    await expect(
      past.getByRole('heading', { level: 2, name: 'Past conferences' })
    ).toBeVisible();
    await expect(past.getByRole('heading', { level: 3 })).toHaveText(
      finished.map(({ event }) => `OUSAC ${event.year}`)
    );
  }

  for (const { event, schedule, speakers } of conferences) {
    const { year } = event;
    const entry = main(page)
      .locator('li, section')
      .filter({
        has: page.getByRole('heading', { name: `OUSAC ${year}`, exact: true }),
      })
      .last();

    await expect(entry).toContainText(
      event.date ? formatDate(event.date) : 'Date not announced yet'
    );
    await expect(
      entry.getByRole('link', { name: `See OUSAC ${year}` })
    ).toHaveAttribute('href', conferenceRoute(year));

    const speakersLink = entry.getByRole('link', { name: `${year} speakers` });
    const scheduleLink = entry.getByRole('link', { name: `${year} schedule` });
    await expectLink(speakersLink, speakers && speakersRoute(year));
    await expectLink(scheduleLink, schedule && scheduleRoute(year));
  }
}

test.describe('all conferences', () => {
  const { date } = currentConference.event;

  test('with no date: the current year leads and says its date is not announced', async ({
    page,
  }) => {
    test.skip(Boolean(date), `OUSAC ${currentYear} has a date.`);
    await open(page, routes.conferences);
    await expectAllConferences(page, false);
  });

  for (const { name, days, isOver } of [
    { name: 'the day before', days: -1, isOver: false },
    { name: 'on the day', days: 0, isOver: false },
    { name: 'the day after', days: 1, isOver: true },
  ]) {
    test(`${name}: the current year ${isOver ? 'has moved into Past conferences' : 'leads, with earlier years under Past conferences'}`, async ({
      page,
    }) => {
      test.skip(!date, `OUSAC ${currentYear} has no date yet.`);
      await open(page, routes.conferences, middayAfter(date!, days));
      await expectAllConferences(page, isOver);
    });
  }

  test('focus moves to the heading when the change removes the focused link', async ({
    page,
  }) => {
    test.skip(!date, `OUSAC ${currentYear} has no date yet.`);
    await open(page, routes.conferences, middayAfter(date!, -1));
    await main(page)
      .getByRole('link', { name: `See OUSAC ${currentYear}` })
      .focus();

    await comeBackAt(page, middayAfter(date!, 1));

    await expect(
      page.locator('#past').getByRole('heading', {
        name: `OUSAC ${currentYear}`,
      })
    ).toBeVisible();
    await expect(h1(page)).toBeFocused();
  });
});

/** Checks the status rows, the day, the speakers and the call for abstracts. */
async function expectComingSections(page: Page, conference: Conference) {
  const { event } = conference;
  const { year, venue, registration, abstracts } = event;
  const status = page.locator('#register');

  await expect(
    status.getByRole('heading', { level: 2, name: 'Where things stand' })
  ).toBeVisible();
  // By its label alone: a row's own text may mention another row's label.
  const row = (label: string) =>
    status
      .locator('dl > div')
      .filter({ has: page.locator('dt').getByText(label, { exact: true }) });

  for (const [label, linkText, state] of [
    ['Registration', 'Register', registration],
    ['Abstracts', 'Submit an abstract', abstracts],
  ] as const) {
    if (state.status === 'open') {
      await expect(row(label)).toContainText('Open.');
      await expect(
        row(label).getByRole('link', { name: linkText })
      ).toHaveAttribute('href', state.url!);
    } else {
      await expect(row(label)).toContainText(
        state.status === 'closed' ? 'Closed.' : 'Not open yet'
      );
      await expect(row(label).getByRole('link')).toHaveCount(0);
    }
  }

  for (const [label, text] of [
    ['Cost', event.cost],
    ['Who can attend', event.whoCanAttend],
    ['Online', event.online],
  ] as const) {
    if (text) await expect(row(label)).toContainText(text.trim());
    else await expect(row(label)).toHaveCount(0);
  }

  if (venue) {
    await expect(row('Venue')).toContainText(venue.name);
    await expect(row('Venue')).not.toContainText(/announced/i);
    const venueSection = page.locator('#venue');
    await expect(venueSection).toContainText(venue.name);
    await expect(
      venueSection.getByRole('link', { name: 'Open in Google Maps' })
    ).toHaveAttribute('href', venue.mapUrl);
    if (venue.room) {
      await expect(row('Venue')).toContainText(venue.room);
    } else {
      // Another year's room must not leak onto a year that has none yet.
      for (const other of conferences) {
        const room = other.event.venue?.room;
        if (room) await expect(main(page)).not.toContainText(room);
      }
      await expect(venueSection).toContainText(
        'The room is not announced yet.'
      );
    }
  } else {
    await expect(page.locator('#venue')).toHaveCount(0);
  }

  // The day: this year's schedule, or how the newest earlier one ran.
  const dayYear = newestWith(conferences, year, 'schedule', currentYear);
  if (dayYear?.schedule) {
    const ownDay = dayYear.event.year === year;
    await expect(
      main(page).getByRole('heading', {
        level: 2,
        name: ownDay ? 'The day' : `How ${dayYear.event.year} ran`,
      })
    ).toBeVisible();
    await expect(
      main(page).getByRole('link', {
        name: ownDay ? 'Full schedule' : `Full ${dayYear.event.year} schedule`,
      })
    ).toHaveAttribute('href', scheduleRoute(dayYear.event.year));
    await expect(status.locator('ol > li')).toHaveCount(
      dayOverview(dayYear.schedule).length
    );
  }

  const speakerYear = newestWith(conferences, year, 'speakers', currentYear);
  const speakerSection = page.locator('#speakers');
  if (speakerYear?.speakers) {
    const ownSpeakers = speakerYear.event.year === year;
    await expect(
      speakerSection.getByRole('heading', {
        level: 2,
        name: ownSpeakers
          ? 'Speakers'
          : `Who spoke in ${speakerYear.event.year}`,
      })
    ).toBeVisible();
    await expect(
      speakerSection.getByRole('link', {
        name: `All ${speakerYear.event.year} speakers`,
      })
    ).toHaveAttribute('href', speakersRoute(speakerYear.event.year));
  } else {
    await expect(speakerSection).toHaveCount(0);
  }

  // A data challenge is shown as soon as the year has one, so old links to
  // it land on the section (see src/lib/old-links.ts).
  const challenge = page.locator('#data-challenge');
  if (event.dataChallenge) {
    await expect(challenge.getByRole('heading', { level: 2 })).toHaveText(
      event.dataChallenge.title
    );
    await expect(challenge).toContainText(event.dataChallenge.text);
  } else {
    await expect(challenge).toHaveCount(0);
  }

  const present = page.locator('#present');
  await expect(
    present.getByRole('heading', { level: 2, name: 'Present your research' })
  ).toBeVisible();
  // The year's own terms, or an earlier year's, labelled with that year.
  const terms = abstractTermsFor(conferences, year, currentYear);
  if (terms) await expect(present).toContainText(terms.terms);
  if (terms && terms.year !== year) {
    await expect(present).toContainText(
      `This is how it worked in ${terms.year}.`
    );
  } else {
    await expect(present).not.toContainText('This is how it worked');
  }
  if (abstracts.status === 'open') {
    await expect(
      present.getByRole('link', { name: 'Submit an abstract' })
    ).toHaveAttribute('href', abstracts.url!);
  } else {
    await expect(present).toContainText(
      abstracts.status === 'closed'
        ? `Abstracts for OUSAC ${year} are closed.`
        : `Abstracts for OUSAC ${year} are not open yet.`
    );
  }
}

/**
 * The venue section from the conference day on: the building, the room if
 * there is one and the map link, with nothing still "to be announced".
 */
async function expectVenueSection(page: Page, venue: Venue | undefined) {
  const venueSection = page.locator('#venue');
  if (!venue) {
    await expect(venueSection).toHaveCount(0);
    return;
  }
  await expect(venueSection).toContainText(venue.name);
  if (venue.room) await expect(venueSection).toContainText(venue.room);
  await expect(venueSection).not.toContainText('not announced');
  await expect(
    venueSection.getByRole('link', { name: 'Open in Google Maps' })
  ).toHaveAttribute('href', venue.mapUrl);
}

/**
 * Checks the page on the conference day. It switches by itself, so it must be
 * true with content nobody has touched: nothing that was only true before.
 */
async function expectLiveSections(page: Page, conference: Conference) {
  const { event, schedule, speakers } = conference;
  const { date, venue, registration } = event;

  for (const outOfDate of [
    /not open yet/i,
    /closer to the day/i,
    /not announced yet/i,
    /will be announced/i,
    /Sponsor OUSAC/,
    /Present your research/,
    /This is how it worked/,
    /How \d{4} ran/,
    /Who spoke in/,
  ]) {
    expect(await ownWords(main(page))).not.toMatch(outOfDate);
  }
  await expect(page.locator('#present')).toHaveCount(0);

  // Late sign-ups still find the form if it is open and its deadline has not
  // passed. Abstracts are never invited on the day.
  const register = main(page).getByRole('link', { name: 'Register' });
  const { status, deadline } = registration;
  if (status === 'open' && !(deadline && deadline < date!)) {
    await expect(register.first()).toHaveAttribute('href', registration.url!);
  } else {
    await expect(register).toHaveCount(0);
  }
  await expect(
    main(page).getByRole('link', { name: 'Submit an abstract' })
  ).toHaveCount(0);

  const today = main(page).getByRole('heading', {
    level: 2,
    name: 'Today’s schedule',
  });
  if (schedule) {
    await expect(today).toBeVisible();
    await expect(
      main(page).getByRole('link', { name: 'Full schedule' })
    ).toHaveAttribute('href', scheduleRoute(event.year));
  } else {
    await expect(today).toHaveCount(0);
  }

  const speakerSection = page.locator('#speakers');
  if (speakers) {
    await expect(
      speakerSection.getByRole('heading', { level: 2, name: 'Speakers' })
    ).toBeVisible();
  } else {
    await expect(speakerSection).toHaveCount(0);
  }

  await expectVenueSection(page, venue);
}

/** Checks that a finished year shows what its content holds and no more. */
async function expectPastSections(page: Page, conference: Conference) {
  const { event, archive, speakers, schedule, sponsors } = conference;
  const { year, venue, dataChallenge } = event;
  const { hasRecordings, hasPhotos } = highlightsOf(archive);

  // Recordings: a plain link, and a button that loads the player.
  const playlistLink = main(page).getByRole('link', {
    name: `Watch the ${year} talks on YouTube`,
  });
  if (hasRecordings) {
    await expect(playlistLink).toHaveAttribute(
      'href',
      playlistUrl(archive!.youtubePlaylistId!)
    );
    await expect(
      page.locator('#highlights').getByRole('button', {
        name: 'Load the YouTube player',
      })
    ).toBeVisible();
  } else {
    await expect(playlistLink).toHaveCount(0);
  }

  for (const [name, address] of [
    ['Read the program', archive?.programUrl],
    ['Read the brochure', archive?.brochureUrl],
  ] as const) {
    await expectLink(main(page).getByRole('link', { name }), address);
  }

  const photos = page.locator('#photos');
  if (hasPhotos) {
    await expect(photos.locator('ul img')).toHaveCount(archive!.photos.length);
    for (const photo of archive!.photos) {
      await expect(
        photos.getByRole('link', { name: photo.alt, exact: true })
      ).toHaveAttribute('href', photo.src);
    }
    await expectLink(
      photos.getByRole('link', { name: 'See every photo on Google Drive' }),
      archive!.photosUrl
    );
  } else {
    await expect(photos).toHaveCount(0);
  }

  // The homepage links to #highlights whenever either exists.
  if (hasRecordings || hasPhotos) {
    await expect(page.locator('#highlights')).toHaveCount(1);
    await expect(main(page)).not.toContainText('not posted yet');
  }

  const speakerSection = page.locator('#speakers');
  if (speakers) {
    await expect(
      speakerSection.getByRole('heading', { level: 2, name: 'Speakers' })
    ).toBeVisible();
    await expect(
      speakerSection.getByRole('link', { name: `All ${year} speakers` })
    ).toHaveAttribute('href', speakersRoute(year));
  } else {
    await expect(speakerSection).toHaveCount(0);
  }

  await expectLink(
    main(page).getByRole('link', { name: `Full ${year} schedule` }),
    schedule && scheduleRoute(year)
  );

  const challenge = page.locator('#data-challenge');
  if (dataChallenge) {
    await expect(
      challenge.getByRole('heading', { level: 2, name: dataChallenge.title })
    ).toBeVisible();
    await expect(challenge).toContainText(dataChallenge.text);
  } else {
    await expect(challenge).toHaveCount(0);
  }

  await expectVenueSection(page, venue);

  const sponsorHeading = main(page).getByRole('heading', {
    level: 2,
    name: `${year} sponsors`,
  });
  if (sponsors) {
    await expect(sponsorHeading).toBeVisible();
    for (const sponsor of sponsors) {
      await expect(
        main(page).getByRole('link', {
          name: newTab(sponsor.name),
          exact: true,
        })
      ).toHaveAttribute('href', sponsor.url);
    }
  } else {
    await expect(sponsorHeading).toHaveCount(0);
  }

  // Nothing about signing up is left on a finished year.
  await expect(page.locator('#register, #present')).toHaveCount(0);
}

/** The date and place in the hero, with nothing left over for a missing city. */
async function expectDateAndPlace(page: Page, { event }: Conference) {
  if (event.date) {
    await expect(hero(page)).toContainText(formatDate(event.date));
  }
  if (event.city) {
    await expect(hero(page)).toContainText(`${event.city}, Ontario`);
  } else {
    // No province, stray comma or blank line where the city would be.
    const lines = await hero(page).locator('h1 + p > span').allTextContents();
    for (const line of lines) {
      expect(line).not.toContain('Ontario');
      expect(line.trim()).toMatch(/^[^,].*[^,\s]$/);
    }
  }
}

for (const conference of pastConferences) {
  const { year } = conference.event;

  test.describe(`the ${year} page, a finished year`, () => {
    test('shows the date and everything the year has', async ({ page }) => {
      await open(page, conferenceRoute(year));

      await expect(h1(page)).toHaveText(`OUSAC ${year} conference`);
      await expectDateAndPlace(page, conference);
      await expect(hero(page)).toContainText(conference.event.summary);
      await expectPastSections(page, conference);
    });

    test('stays the same whatever the date', async ({ page }) => {
      await open(page, conferenceRoute(year), new Date('2000-01-01T17:00:00Z'));
      await expect(h1(page)).toHaveText(`OUSAC ${year} conference`);
      await expect(page.locator('#register')).toHaveCount(0);
    });
  });
}

for (const conference of datedConferences) {
  const { event, schedule, archive } = conference;
  const { year, date, registration } = event;
  const address = conferenceRoute(year);

  test.describe(`the ${year} page with no date`, () => {
    test.skip(Boolean(date), `OUSAC ${year} has a date.`);

    test('says the date is not announced and where things stand', async ({
      page,
    }) => {
      await open(page, address);
      await expect(h1(page)).toHaveText(`OUSAC ${year} conference`);
      await expect(hero(page)).toContainText('Date not announced yet');
      await expectComingSections(page, conference);
    });
  });

  test.describe(`the ${year} page with its date announced`, () => {
    test.skip(!date, `OUSAC ${year} has no date yet.`);

    test('before the day: date, place and where things stand', async ({
      page,
    }) => {
      await open(page, address, middayAfter(date!, -1));

      await expect(h1(page)).toHaveText(`OUSAC ${year} conference`);
      await expectDateAndPlace(page, conference);
      await expect(hero(page)).toContainText(event.summary);

      const register = hero(page).getByRole('link', { name: 'Register' });
      const news = hero(page).getByRole('link', {
        name: 'Get registration news on Instagram',
      });
      await expectLink(
        register,
        registration.status === 'open' && registration.url
      );
      await expectLink(
        news,
        registration.status === 'not-open' && settings.socials.instagram
      );
      if (registration.status === 'closed') {
        await expect(hero(page)).toContainText('Registration is closed.');
      }

      await expectComingSections(page, conference);
    });

    test('on the day: says it is today and links to the schedule if there is one', async ({
      page,
    }) => {
      await open(page, address, middayAfter(date!, 0));

      await expect(h1(page)).toHaveText(`OUSAC ${year} is today`);
      await expectDateAndPlace(page, conference);
      await expectLink(
        hero(page).getByRole('link', { name: 'See today’s schedule' }),
        schedule && scheduleRoute(year)
      );
      await expectLiveSections(page, conference);
    });

    test('the day after: becomes a finished year by itself', async ({
      page,
    }) => {
      await open(page, address, middayAfter(date!, 1));

      await expect(h1(page)).toHaveText(`OUSAC ${year} conference`);
      await expectDateAndPlace(page, conference);
      await expectPastSections(page, conference);

      // Until recordings or photos are added, the page says so plainly.
      const { hasRecordings, hasPhotos } = highlightsOf(archive);
      if (!hasRecordings && !hasPhotos) {
        await expect(page.locator('#highlights')).toContainText(
          `Recordings and photos from OUSAC ${year} are not posted yet.`
        );
      }
    });

    // The state follows Toronto's date, not the visitor's.
    for (const timezoneId of ['Asia/Tokyo', 'America/Vancouver']) {
      test.describe(`for a visitor in ${timezoneId}`, () => {
        test.use({ timezoneId });

        test('it is today all through the Toronto day, and over the day after', async ({
          page,
        }) => {
          await open(page, address, middayAfter(date!, 0));
          await expect(h1(page)).toHaveText(`OUSAC ${year} is today`);

          await open(page, address, middayAfter(date!, 1));
          await expect(h1(page)).toHaveText(`OUSAC ${year} conference`);
          await expect(page.locator('#register')).toHaveCount(0);
        });
      });
    }

    test('focus moves to the new heading when the change removes the focused link', async ({
      page,
    }) => {
      await open(page, address, middayAfter(date!, -1));
      // Any link will do: the whole view is replaced. A new year may have no
      // venue yet, so none is named here.
      await main(page).getByRole('link').first().focus();

      await comeBackAt(page, middayAfter(date!, 1));

      await expect(page.locator('#register')).toHaveCount(0);
      await expect(h1(page)).toBeFocused();
    });
  });
}

test.describe('pages a year does not have', () => {
  for (const { event, schedule, speakers } of conferences) {
    test(`${event.year}: schedule and speakers pages exist only with content`, async ({
      page,
    }) => {
      const scheduleStatus = (await page.goto(scheduleRoute(event.year)))!;
      expect(scheduleStatus.status()).toBe(schedule ? 200 : 404);
      const speakersStatus = (await page.goto(speakersRoute(event.year)))!;
      expect(speakersStatus.status()).toBe(speakers ? 200 : 404);
    });
  }

  test('a year with no folder is not found', async ({ page }) => {
    const before = Math.min(...conferences.map(({ event }) => event.year)) - 1;
    expect((await page.goto(conferenceRoute(before)))!.status()).toBe(404);
  });
});

for (const { event, schedule = [], speakers = [] } of withSchedule) {
  const { year } = event;

  test(`the ${year} schedule starts on the first screen of a laptop`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await open(page, scheduleRoute(year));
    await expect(main(page).locator('ol > li').first()).toBeInViewport({
      ratio: 1,
    });
  });

  test(`the ${year} schedule lists every entry in time order`, async ({
    page,
  }) => {
    await open(page, scheduleRoute(year));
    await expect(h1(page)).toHaveText(`OUSAC ${year} schedule`);
    if (event.date) {
      await expect(hero(page)).toContainText(formatDate(event.date));
    }
    await expect(hero(page)).toContainText('Toronto time');

    const inTimeOrder = [...schedule].sort((a, b) =>
      a.start.localeCompare(b.start)
    );
    const rows = main(page).locator('ol > li');
    await expect(rows).toHaveCount(schedule.length);
    await expect(rows.locator('> p')).toHaveText(
      inTimeOrder.map(
        (item) =>
          formatTime(item.start) +
          (item.end ? ` to ${formatTime(item.end)}` : '')
      )
    );
    for (const [index, item] of inTimeOrder.entries()) {
      await expect(rows.nth(index)).toContainText(item.title);
      for (const id of item.speakerIds) {
        const speaker = speakers.find((person) => person.id === id);
        if (speaker)
          await expect(rows.nth(index)).toContainText(nameOf(speaker));
      }
    }

    await expect(
      main(page).getByRole('link', { name: `OUSAC ${year} conference` })
    ).toHaveAttribute('href', conferenceRoute(year));
  });
}

const groups = [
  { category: 'keynote', title: 'Keynotes' },
  { category: 'panel', title: 'Panel' },
  { category: 'student', title: 'Student presenters' },
] as const;

for (const { event, speakers = [] } of withSpeakers) {
  const { year } = event;

  test(`the ${year} speakers page groups everyone under Keynotes, Panel and Student presenters`, async ({
    page,
  }) => {
    await open(page, speakersRoute(year));
    await expect(h1(page)).toHaveText(`OUSAC ${year} speakers`);

    for (const { category, title } of groups) {
      const people = speakers.filter((person) => person.category === category);
      const group = main(page)
        .locator('section')
        .filter({
          has: page.getByRole('heading', {
            level: 2,
            name: title,
            exact: true,
          }),
        });
      if (people.length === 0) {
        await expect(group).toHaveCount(0);
        continue;
      }
      await expect(group.getByRole('heading', { level: 3 })).toHaveText(
        people.map(nameOf)
      );
    }
    await expect(main(page).getByRole('heading', { level: 3 })).toHaveCount(
      speakers.length
    );

    // The first photo is on screen at once, so it does not wait. The rest do.
    const photos = main(page).locator('li img');
    await expect(photos.first()).toHaveAttribute('loading', 'eager');
    await expect(
      main(page).locator('li img:not([loading="lazy"])')
    ).toHaveCount(1);
  });

  test(`the ${year} speakers page gives each person their details and only real links`, async ({
    page,
  }) => {
    await open(page, speakersRoute(year));

    const inPageOrder = groups.flatMap(({ category }) =>
      speakers.filter((person) => person.category === category)
    );
    for (const [index, speaker] of inPageOrder.entries()) {
      const card = main(page)
        .locator('li')
        .filter({ has: page.getByRole('heading') })
        .nth(index);
      await expect(card.getByRole('heading')).toHaveText(nameOf(speaker));
      await expect(card).toContainText(
        `${speaker.role}, ${speaker.organization}`
      );
      if (speaker.bio) await expect(card).toContainText(speaker.bio);
      if (speaker.linkedin) {
        await expect(card.getByRole('link')).toHaveAttribute(
          'href',
          speaker.linkedin
        );
      } else {
        await expect(card.locator('a')).toHaveCount(0);
      }

      // No photo is drawn larger than its file.
      const photo = card.locator('img');
      await photo.scrollIntoViewIfNeeded();
      const realWidth = () =>
        photo.evaluate((image: HTMLImageElement) => image.naturalWidth);
      await expect.poll(realWidth).toBeGreaterThan(0);
      expect((await photo.boundingBox())!.width).toBeLessThanOrEqual(
        await realWidth()
      );
    }
    await expect(main(page).locator('a[href=""], a:not([href])')).toHaveCount(
      0
    );
  });
}

// YouTube and Google Maps only hear about a visitor who asks for them.
const OUTSIDE = /youtube|ytimg|google\.com\/maps|gstatic|googleapis/;

/** Answers YouTube and Google Maps here, and lists what was asked of them. */
async function watchOutsideRequests(page: Page): Promise<string[]> {
  const asked: string[] = [];
  await page.route(OUTSIDE, (route) => {
    asked.push(route.request().url());
    return route.fulfill({ contentType: 'text/html', body: '<p>Stand-in</p>' });
  });
  return asked;
}

for (const { event, archive } of conferences) {
  const { year, venue } = event;
  const playlistId = archive?.youtubePlaylistId;
  // A dated year shows its recordings once it is over.
  const afterTheDay = event.date ? middayAfter(event.date, 1) : undefined;

  test.describe(`recordings and map on the ${year} page`, () => {
    test('the YouTube player loads only when its button is pressed', async ({
      page,
    }) => {
      test.skip(!playlistId, `OUSAC ${year} has no recordings.`);
      const asked = await watchOutsideRequests(page);
      await open(page, conferenceRoute(year), afterTheDay);
      await page.waitForLoadState('networkidle');
      expect(asked).toEqual([]);
      await expect(page.locator('iframe')).toHaveCount(0);

      // One of the year's own photos sits behind the button, as decoration.
      const poster = page.locator('#highlights .click-to-load img');
      if (archive!.photos.length > 0) {
        await expect(poster).toHaveAttribute('alt', '');
        expect(archive!.photos.map(({ src }) => src)).toContain(
          await poster.getAttribute('src')
        );
      } else {
        await expect(poster).toHaveCount(0);
      }

      const highlights = page.locator('#highlights');
      await expect(
        highlights.getByRole('link', {
          name: `Watch the ${year} talks on YouTube`,
        })
      ).toBeVisible();
      await highlights
        .getByRole('button', { name: 'Load the YouTube player' })
        .focus();
      await page.keyboard.press('Enter');

      const frame = highlights.locator('iframe');
      await expect(frame).toHaveAttribute('src', playlistEmbedUrl(playlistId!));
      await expect(frame).toHaveAttribute('title', /\S/);
      await expect(frame).toBeFocused();
      await expect.poll(() => asked).not.toEqual([]);
      for (const address of asked) {
        expect(new URL(address).hostname).toBe('www.youtube-nocookie.com');
      }
      // The plain link stays beside the player.
      await expect(
        highlights.getByRole('link', {
          name: `Watch the ${year} talks on YouTube`,
        })
      ).toBeVisible();
    });

    // The box only holds a button until the map is asked for, so on a phone
    // it stays short, whatever the text size, and never cuts its button off.
    for (const { width, doubled } of [
      { width: 390, doubled: false },
      { width: 320, doubled: false },
      { width: 390, doubled: true },
      { width: 320, doubled: true },
    ]) {
      test(`the map box stays short at ${width}px${doubled ? ' with 200% text' : ''}`, async ({
        page,
      }) => {
        test.skip(!venue?.mapEmbedUrl, `OUSAC ${year} has no map to embed.`);
        test.skip(!isPhone(), 'Phone sizes run once, in the phone project.');
        await page.setViewportSize({ width, height: 800 });
        if (doubled) await doubleTheText(page);
        await open(page, conferenceRoute(year), afterTheDay);

        const box = await page.locator('#venue .click-to-load').boundingBox();
        const button = await page
          .locator('#venue')
          .getByRole('button', { name: 'Load the Google map' })
          .boundingBox();
        // The focus ring reaches 6px past the button on every side.
        const RING = 6;
        expect(button!.x - RING).toBeGreaterThanOrEqual(box!.x);
        expect(button!.y - RING).toBeGreaterThanOrEqual(box!.y);
        expect(button!.x + button!.width + RING).toBeLessThanOrEqual(
          box!.x + box!.width
        );
        expect(button!.y + button!.height + RING).toBeLessThanOrEqual(
          box!.y + box!.height
        );
        // No taller than 200px, unless large text makes the button itself
        // need more: then only as tall as the button and a little space.
        expect(box!.height).toBeLessThanOrEqual(
          Math.max(200, button!.height + 40)
        );
      });
    }

    test('the map loads only when its button is pressed', async ({ page }) => {
      test.skip(!venue?.mapEmbedUrl, `OUSAC ${year} has no map to embed.`);
      const asked = await watchOutsideRequests(page);
      await open(page, conferenceRoute(year), afterTheDay);
      await page.waitForLoadState('networkidle');
      expect(asked).toEqual([]);

      const venueSection = page.locator('#venue');
      await venueSection
        .getByRole('button', { name: 'Load the Google map' })
        .focus();
      await page.keyboard.press('Enter');

      const frame = venueSection.locator('iframe');
      await expect(frame).toHaveAttribute('src', venue!.mapEmbedUrl!);
      await expect(frame).toHaveAttribute('title', /\S/);
      await expect(frame).toBeFocused();
      await expect.poll(() => asked).toContain(venue!.mapEmbedUrl!);
      await expect(
        venueSection.getByRole('link', { name: 'Open in Google Maps' })
      ).toBeVisible();
    });
  });

  // The connection is slow, or the visitor's network refuses the site.
  for (const state of ['slow', 'refused'] as const) {
    test(`a player or map on the ${year} page that is ${state} leaves a message and its link`, async ({
      page,
    }) => {
      test.skip(!playlistId && !venue?.mapEmbedUrl, 'Nothing to load.');
      // A slow one is simply never answered.
      await page.route(OUTSIDE, (route) =>
        state === 'refused' ? route.abort() : undefined
      );
      await open(page, conferenceRoute(year), afterTheDay);

      const buttons = main(page).getByRole('button', { name: /^Load the/ });
      const count = await buttons.count();
      expect(count).toBeGreaterThan(0);
      for (let left = count; left > 0; left--) await buttons.first().click();

      const messages = main(page).getByText(
        'Loading. If nothing shows here, use the link below.'
      );
      await expect(messages).toHaveCount(count);
      for (const message of await messages.all()) {
        await expect(message).toBeVisible();
      }
    });
  }
}

for (const { event, archive } of pastConferences) {
  const { year } = event;
  const photos = archive?.photos ?? [];

  test.describe(`the button to the photos on the ${year} page`, () => {
    test.skip(photos.length === 0, `OUSAC ${year} has no photos.`);

    /** Counts how many steps the page scrolls in while `move` happens. */
    async function scrollSteps(page: Page, move: () => Promise<unknown>) {
      await page.evaluate(() => {
        document.documentElement.dataset.steps = '0';
        document.addEventListener('scroll', () => {
          const { dataset } = document.documentElement;
          dataset.steps = String(Number(dataset.steps) + 1);
        });
      });
      await move();
      // Until the page has been still for a moment.
      let before = -1;
      await expect
        .poll(
          async () => {
            const now = await page.evaluate(() => window.scrollY);
            const isStill = now === before;
            before = now;
            return isStill;
          },
          { intervals: [300] }
        )
        .toBe(true);
      return page.evaluate(() =>
        Number(document.documentElement.dataset.steps)
      );
    }
    const button = (page: Page) =>
      hero(page).getByRole('link', { name: 'See the photos' });

    test('glides there, takes the keyboard along, and Back is instant', async ({
      page,
    }) => {
      await open(page, conferenceRoute(year));
      expect(
        await scrollSteps(page, () => button(page).click())
      ).toBeGreaterThan(3);
      await expect(page.locator('#photos h2')).toBeInViewport();

      await page.keyboard.press('Tab');
      await expect(
        page.locator('#photos').getByRole('link').first()
      ).toBeFocused();

      // Past the half second in which the press makes scrolling smooth.
      await expect(page.locator('html[data-gliding]')).toHaveCount(0);
      expect(await scrollSteps(page, () => page.goBack())).toBeLessThanOrEqual(
        2
      );
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    });

    test('jumps for a visitor who asked for less movement', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await open(page, conferenceRoute(year));
      expect(
        await scrollSteps(page, () => button(page).click())
      ).toBeLessThanOrEqual(2);
      await expect(page.locator('#photos h2')).toBeInViewport();
    });

    test('nothing moves or fades for that visitor, with the viewer open', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await open(page, conferenceRoute(year));
      const thumbnail = page.locator('#photos').getByRole('link').first();
      await expectTakenOver(thumbnail);
      await thumbnail.click();
      await expect(page.getByRole('dialog')).toBeVisible();
      expect(await movingParts(page)).toEqual([]);
    });
  });
}

for (const { event, archive } of pastConferences) {
  const { year } = event;
  const photos = archive?.photos ?? [];

  test.describe(`photos on the ${year} page`, () => {
    test.skip(photos.length < 2, `OUSAC ${year} has fewer than two photos.`);

    const viewer = (page: Page) =>
      page.getByRole('dialog', { name: `OUSAC ${year} photos` });
    const thumbnail = (page: Page, index: number) =>
      page
        .locator('#photos')
        .getByRole('link', { name: photos[index].alt, exact: true });

    /** Opens the year's page and the viewer on one photo. */
    async function openViewer(page: Page, index: number) {
      await open(page, conferenceRoute(year));
      await expectTakenOver(thumbnail(page, index));
      await thumbnail(page, index).click();
      await expect(viewer(page)).toBeVisible();
    }

    /** The viewer shows this photo and announces its place and description. */
    async function expectShown(page: Page, index: number) {
      const image = viewer(page).locator('img');
      await expect(image).toHaveAttribute('src', photos[index].src);
      const caption = viewer(page).locator('[aria-live="polite"]');
      await expect(caption).toContainText(
        `Photo ${index + 1} of ${photos.length}`
      );
      await expect(caption).toContainText(photos[index].alt);
      // The description is the caption, so it is not read a second time as
      // the picture's own name.
      await expect(image).toHaveAttribute('alt', '');
    }

    test('the gallery opens by keyboard, arrows move, Escape closes and focus returns', async ({
      page,
    }) => {
      await open(page, conferenceRoute(year));
      const opener = thumbnail(page, 1);
      await expectTakenOver(opener);

      await opener.focus();
      await page.keyboard.press('Enter');
      await expect(viewer(page)).toBeVisible();
      await expectShown(page, 1);

      await page.keyboard.press('ArrowRight');
      await expectShown(page, 2 % photos.length);
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('ArrowLeft');
      await expectShown(page, 0);
      // Past either end it carries on from the other.
      await page.keyboard.press('ArrowLeft');
      await expectShown(page, photos.length - 1);

      await page.keyboard.press('Escape');
      await expect(viewer(page)).toBeHidden();
      await expect(opener).toBeFocused();
    });

    test('the gallery has real Previous, Next and Close buttons', async ({
      page,
    }) => {
      await openViewer(page, 0);
      await expectShown(page, 0);

      for (const name of ['Previous', 'Next', 'Close']) {
        const button = viewer(page).getByRole('button', { name, exact: true });
        await expect(button).toBeVisible();
        expect(await button.evaluate((element) => element.tagName)).toBe(
          'BUTTON'
        );
        expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }

      await viewer(page).getByRole('button', { name: 'Next' }).click();
      await expectShown(page, 1);
      await viewer(page).getByRole('button', { name: 'Previous' }).click();
      await expectShown(page, 0);

      expect(await accessibilityProblems(page)).toEqual([]);

      await viewer(page).getByRole('button', { name: 'Close' }).click();
      await expect(viewer(page)).toBeHidden();
      await expect(thumbnail(page, 0)).toBeFocused();
    });

    test('a Ctrl or Cmd click opens the photo in a new tab, not the viewer', async ({
      page,
    }) => {
      await open(page, conferenceRoute(year));
      await expectTakenOver(thumbnail(page, 0));

      const newTab = page.context().waitForEvent('page');
      await thumbnail(page, 0).click({ modifiers: ['ControlOrMeta'] });
      await expect(await newTab).toHaveURL(photos[0].src);
      await expect(viewer(page)).toBeHidden();
    });

    test('the open photo fits a 320px screen', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 700 });
      await openViewer(page, 0);

      const box = (await viewer(page).locator('img').boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(320);
      expect(box.y + box.height).toBeLessThanOrEqual(700);
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
    });

    // A phone on its side, or a small window with large text, leaves little
    // height. The photo keeps a useful size and the viewer scrolls instead.
    for (const { name, size, doubled } of [
      {
        name: 'a 640x360 screen with 200% text',
        size: { width: 640, height: 360 },
        doubled: true,
      },
      {
        name: 'a 320x256 screen',
        size: { width: 320, height: 256 },
        doubled: false,
      },
    ]) {
      test(`the open photo stays large enough to see on ${name}`, async ({
        page,
      }) => {
        await page.setViewportSize(size);
        if (doubled) await doubleTheText(page);
        await openViewer(page, 0);
        await expect(
          viewer(page).getByRole('button', { name: 'Close' })
        ).toBeInViewport({ ratio: 1 });

        for (const index of [0, 1]) {
          await expectShown(page, index);
          const image = viewer(page).locator('img');
          await expect
            .poll(() =>
              image.evaluate((element: HTMLImageElement) => element.complete)
            )
            .toBe(true);
          const box = (await image.boundingBox())!;
          // A very wide photo is as large as the screen's width allows.
          if (box.width < size.width * 0.8) {
            expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(150);
          }
          expect(box.width).toBeLessThanOrEqual(size.width);
          // Every button can still be reached, by scrolling if need be.
          await viewer(page).getByRole('button', { name: 'Next' }).click();
        }
        expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);

        await viewer(page).getByRole('button', { name: 'Close' }).click();
        await expect(viewer(page)).toBeHidden();
      });
    }

    test('the page behind the open gallery does not scroll, and does again once it closes', async ({
      page,
    }) => {
      const scrollTop = () => page.evaluate(() => window.scrollY);
      const wheel = async () => {
        await page.mouse.move(100, 100);
        await page.mouse.wheel(0, 400);
        await page.waitForTimeout(200);
      };

      for (const close of [
        () => page.keyboard.press('Escape'),
        () => viewer(page).getByRole('button', { name: 'Close' }).click(),
      ]) {
        await openViewer(page, 0);
        const before = await scrollTop();
        await wheel();
        expect(await scrollTop()).toBe(before);

        await close();
        await expect(viewer(page)).toBeHidden();
        await wheel();
        expect(await scrollTop()).toBeGreaterThan(before);
      }
    });
  });
}

test.describe('with JavaScript off', () => {
  test.use({ javaScriptEnabled: false });

  for (const { event, archive, schedule, speakers } of pastConferences) {
    const { year, venue } = event;

    test(`the ${year} page still reaches recordings, the map and full-size photos`, async ({
      page,
      request,
    }) => {
      await page.goto(conferenceRoute(year));
      await expect(h1(page)).toHaveText(`OUSAC ${year} conference`);

      if (archive?.youtubePlaylistId) {
        await expect(
          main(page).getByRole('link', {
            name: `Watch the ${year} talks on YouTube`,
          })
        ).toHaveAttribute('href', playlistUrl(archive.youtubePlaylistId));
      }
      if (venue) {
        await expect(
          main(page).getByRole('link', { name: 'Open in Google Maps' })
        ).toHaveAttribute('href', venue.mapUrl);
      }
      // Buttons that need JavaScript are not offered.
      await expect(main(page).getByRole('button')).toHaveCount(0);

      for (const photo of archive?.photos ?? []) {
        await expect(
          page
            .locator('#photos')
            .getByRole('link', { name: photo.alt, exact: true })
        ).toHaveAttribute('href', photo.src);
        expect((await request.get(photo.src)).ok()).toBe(true);
      }

      if (schedule) {
        await main(page)
          .getByRole('link', { name: `Full ${year} schedule` })
          .click();
        await expect(main(page).locator('ol > li')).toHaveCount(
          schedule.length
        );
      }
      if (speakers) {
        await page.goto(speakersRoute(year));
        await expect(main(page).getByRole('heading', { level: 3 })).toHaveCount(
          speakers.length
        );
      }
    });
  }

  test('the current year still shows its details from the last build', async ({
    page,
  }) => {
    const { event } = currentConference;
    const builtPage = path.join(
      __dirname,
      '../../out',
      conferenceRoute(event.year),
      'index.html'
    );
    expect(existsSync(builtPage)).toBe(true);

    await page.goto(conferenceRoute(event.year));
    await expect(page.locator('h1')).toHaveCount(1);
    if (event.date && getConferencePhase(event.date, new Date()) !== 'past') {
      await expect(hero(page)).toContainText(formatDate(event.date));
    }
  });
});
