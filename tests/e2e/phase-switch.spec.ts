// Pages that follow the conference date must open from any link, and at the
// right place, while they change to the state for today. Opened before, on
// and after the day, so the page is also seen changing state on load.
import { expect, test, type Page } from '@playwright/test';

import settings from '../../content/settings';
import { oldLinks } from '../../src/lib/old-links';
import { conferenceRoute, routes } from '../../src/lib/routes';
import { conferences, currentConference } from './content';
import { comeBackAt, middayAfter, states, waitForState } from './helpers';

const { date, venue } = currentConference.event;
const yearPage = conferenceRoute(settings.currentYear);

// A stray "%" once replaced the whole page with "Something went wrong".
const badLinks = [
  `${routes.home}#%`,
  `${yearPage}#100%`,
  // A section that exists nowhere, written correctly and with a space.
  `${routes.conferences}#no%20such%20section`,
];

for (const address of badLinks) {
  for (const { name, now } of states) {
    test(`${address} opens ${name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.clock.setFixedTime(now);
      await page.goto(address);
      await waitForState(page, now);

      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).not.toHaveText('Something went wrong');
      expect(errors).toEqual([]);
    });
  }
}

const scrollTop = (page: Page) => page.evaluate(() => window.scrollY);

/**
 * How far the page is from where a link to the section should land: with the
 * section at the top of the screen, or as near as the end of the page allows.
 */
const missedBy = (page: Page, id: string) =>
  page.evaluate((sectionId) => {
    const top =
      document.getElementById(sectionId)!.getBoundingClientRect().top +
      window.scrollY;
    const furthest = document.documentElement.scrollHeight - window.innerHeight;
    return Math.abs(Math.round(window.scrollY - Math.min(top, furthest)));
  }, id);

test.describe('a link to a section, while the page changes state', () => {
  test.skip(!date, `OUSAC ${settings.currentYear} has no date yet.`);

  const venuePage = `${yearPage}#venue`;
  const oldVenueLinks = oldLinks(conferences, settings.currentYear)
    .filter(({ to }) => to === venuePage)
    .map(({ from }) => from);

  for (const address of [venuePage, ...oldVenueLinks]) {
    for (const { name, now } of states) {
      test(`${address} lands on the venue ${name}`, async ({ page }) => {
        test.skip(!venue, 'The venue is not announced yet.');
        await page.clock.setFixedTime(now);
        await page.goto(address);
        await page.waitForURL((url) => url.href.endsWith(venuePage));
        await waitForState(page, now);

        await expect.poll(() => missedBy(page, 'venue')).toBeLessThanOrEqual(1);
        await expect(page.locator('#venue h2')).toBeInViewport();
      });
    }
  }

  test('a link to a section that is gone after the day starts at the top', async ({
    page,
  }) => {
    const now = middayAfter(date!, 1);
    await page.clock.setFixedTime(now);
    await page.goto(`${yearPage}#register`);
    await waitForState(page, now);

    await expect(page.locator('#register')).toHaveCount(0);
    await expect.poll(() => scrollTop(page)).toBe(0);
  });

  // Someone reading in a tab left open through midnight is not moved,
  // whether the section in the address is still there or not.
  for (const section of ['venue', 'register']) {
    test(`an open tab at #${section} stays where the reader is when the day is over`, async ({
      page,
    }) => {
      test.skip(section === 'venue' && !venue, 'No venue yet.');
      const before = middayAfter(date!, 0);
      const after = middayAfter(date!, 1);
      await page.clock.setFixedTime(before);
      await page.goto(`${yearPage}#${section}`);
      await waitForState(page, before);
      // The reader has moved on from the section, to near the top.
      await page.evaluate(() => window.scrollTo(0, 150));

      await comeBackAt(page, after);
      await waitForState(page, after);

      // Long enough for a late jump to show.
      await page.waitForTimeout(300);
      expect(await scrollTop(page)).toBe(150);
    });
  }
});
