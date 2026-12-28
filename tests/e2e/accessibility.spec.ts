// The accessibility checks that follow the sitemap: every page the site
// lists, and the "not found" page, in every state the conference date puts
// them in. A page or year added later is checked without being listed here.
//
// The rules are axe's for WCAG 2.2 AA and its best practices, with none
// switched off. If one reports a problem, fix the page, not this file.
//
// Also here: the same check with the phone menu open and with a map or
// video loaded, and no sideways scrolling on a small phone. The other files
// check each kind of page in more detail. The open photo viewer is in
// conference.spec.ts, beside its keyboard tests, and the pages that forward
// old addresses, which the sitemap leaves out, are in pages.spec.ts.
import { expect, test, type Page } from '@playwright/test';

import { playlistEmbedUrl } from '../../src/lib/conference';
import { conferenceRoute, routes, sitePages } from '../../src/lib/routes';
import { conferences } from './content';
import {
  accessibilityProblems as problems,
  doubleTheText,
  isPhone,
  middayAfter,
  sidewaysScroll,
  states,
  waitForState,
} from './helpers';

const NOT_FOUND = '/no-such-page/';
const addresses = [...sitePages(conferences), NOT_FOUND];

/** Opens a page at `now` and waits until the browser has taken it over. */
async function open(page: Page, address: string, now = new Date()) {
  await page.clock.setFixedTime(now);
  await page.goto(address);
  await waitForState(page, now);
}

// The homepage, the list of conferences and the current year's page change
// on the conference day and again the day after.
for (const { name, now } of states) {
  test.describe(name, () => {
    for (const address of addresses) {
      test(`${address} passes the accessibility rules`, async ({ page }) => {
        await open(page, address, now);

        expect(await problems(page)).toEqual([]);
      });
    }

    test('the homepage passes with the phone menu open', async ({ page }) => {
      test.skip(!isPhone(), 'The menu button only shows on phones.');
      await open(page, routes.home, now);
      const banner = page.getByRole('banner');
      await banner.getByRole('button', { name: 'Menu' }).click();
      await expect(
        banner.getByRole('navigation', { name: 'Main' }).getByRole('link')
      ).not.toHaveCount(0);

      expect(await problems(page)).toEqual([]);
    });
  });
}

// A map or video comes from Google or YouTube once its button is pressed.
// Here every request that leaves the site is answered with a stand-in page,
// so the tests need no internet and tell those sites nothing.
const STAND_IN =
  '<!doctype html><html lang="en"><title>Stand-in</title><main aria-label="Stand-in"><h1>Stand-in</h1></main></html>';

async function answerOutsideRequests(page: Page) {
  await page.route(
    (url) => url.hostname !== 'localhost',
    (route) => route.fulfill({ contentType: 'text/html', body: STAND_IN })
  );
}

for (const { event, archive } of conferences) {
  const { year, venue } = event;
  const playlistId = archive?.youtubePlaylistId;
  // A dated year shows its recordings once it is over.
  const afterTheDay = event.date ? middayAfter(event.date, 1) : undefined;

  test.describe(`the ${year} page with what it embeds loaded`, () => {
    test('passes with the map loaded', async ({ page }) => {
      test.skip(!venue?.mapEmbedUrl, `OUSAC ${year} has no map to embed.`);
      await answerOutsideRequests(page);
      await open(page, conferenceRoute(year), afterTheDay);
      await page.getByRole('button', { name: 'Load the Google map' }).click();
      await expect(page.locator('#venue iframe')).toHaveAttribute(
        'src',
        venue!.mapEmbedUrl!
      );

      expect(await problems(page)).toEqual([]);
    });

    test('passes with the YouTube player loaded', async ({ page }) => {
      test.skip(!playlistId, `OUSAC ${year} has no recordings.`);
      await answerOutsideRequests(page);
      await open(page, conferenceRoute(year), afterTheDay);
      await page
        .getByRole('button', { name: 'Load the YouTube player' })
        .click();
      await expect(page.locator('#highlights iframe')).toHaveAttribute(
        'src',
        playlistEmbedUrl(playlistId!)
      );

      expect(await problems(page)).toEqual([]);
    });
  });
}

for (const doubled of [false, true]) {
  test(`nothing scrolls sideways at 320px${doubled ? ' with 200% text' : ''}, on any page`, async ({
    page,
  }) => {
    test.skip(!isPhone(), 'Phone sizes run once, in the phone project.');
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 320, height: 700 });
    if (doubled) await doubleTheText(page);

    const scrolling: string[] = [];
    for (const address of addresses) {
      await open(page, address);
      await page.evaluate(() => document.fonts.ready);
      if ((await sidewaysScroll(page)) > 0) scrolling.push(address);
    }
    expect(scrolling).toEqual([]);
  });
}
