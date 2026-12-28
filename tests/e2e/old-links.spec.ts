// Addresses the old site used. Each one must still land on the right page
// and section, with or without its last slash, and with JavaScript off.
//
// Where each goes is worked out from content/ (see src/lib/old-links.ts), so
// adding a year, a schedule or a venue needs no change in this file.
import { expect, test, type Page } from '@playwright/test';

import settings from '../../content/settings';
import { getConferencePhase } from '../../src/lib/conference-phase';
import { oldLinks, type OldLink } from '../../src/lib/old-links';
import { conferenceRoute } from '../../src/lib/routes';
import { conferences, currentConference } from './content';
import { middayAfter, stopForwarding } from './helpers';

const { currentYear } = settings;
const { date } = currentConference.event;
const links = oldLinks(conferences, currentYear);

// #register and #present are on the current year's page only until its
// conference day. After that the old link lands at the top of that page.
const untilTheDay = (link: OldLink) =>
  link.to.startsWith(`${conferenceRoute(currentYear)}#`) &&
  ['#register', '#present'].some((hash) => link.to.endsWith(hash));

/** Opens an old address and waits until the browser is at the new one. */
async function follow(page: Page, address: string, link: OldLink) {
  await page.goto(address);
  await page.waitForURL((url) => `${url.pathname}${url.hash}` === link.to, {
    timeout: 10_000,
  });
  // The new page is a real one, not "not found" or another forwarding page.
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).not.toHaveText(
    /page not found|this page has moved/i
  );
}

const section = (page: Page, link: OldLink) =>
  page.locator(`[id="${link.to.split('#')[1]}"]`);

for (const link of links) {
  const hasSection = link.to.includes('#');
  const addresses = [link.from, link.from.replace(/\/$/, '')];

  test.describe(`${link.from} goes to ${link.to}`, () => {
    for (const address of addresses) {
      test(`from ${address}`, async ({ page }) => {
        await follow(page, address, link);

        if (!hasSection) return;
        // Whether the section is there today depends on the date.
        const gone =
          untilTheDay(link) &&
          ['live', 'past'].includes(getConferencePhase(date, new Date()));
        if (!gone) {
          await expect(section(page, link)).toHaveCount(1);
          await expect(section(page, link)).toBeInViewport();
        }
      });
    }

    if (untilTheDay(link) && date) {
      test('the day before the conference, the section is there', async ({
        page,
      }) => {
        await page.clock.setFixedTime(middayAfter(date, -1));
        await follow(page, link.from, link);
        await expect(section(page, link)).toHaveCount(1);
        await expect(section(page, link)).toBeInViewport();
      });

      test('after the conference, it lands at the top of that year’s page', async ({
        page,
      }) => {
        await page.clock.setFixedTime(middayAfter(date, 1));
        await follow(page, link.from, link);
        await expect(page.locator('h1')).toHaveText(
          `OUSAC ${currentYear} conference`
        );
        await expect(page.locator('h1')).toBeInViewport();
        await expect(section(page, link)).toHaveCount(0);
      });
    }

    test('tells search engines where the page went', async ({ request }) => {
      const html = await (await request.get(link.from)).text();
      const head = html.slice(0, html.indexOf('</head>'));

      expect(head).toContain(
        `<meta http-equiv="refresh" content="0;url=${link.to}"/>`
      );
      // Google reads an instant refresh as a permanent move. "noindex" could
      // stop it from passing the old address's standing on to the new page.
      expect(head).not.toContain('noindex');
      // The new page, without the #section.
      expect(head).toContain(
        `<link rel="canonical" href="${settings.siteUrl.replace(/\/$/, '')}${link.to.split('#')[0]}"/>`
      );
    });

    test('shows a link to the new page', async ({ page }) => {
      await stopForwarding(page);
      await page.goto(link.from);

      await expect(page.locator('h1')).toHaveText('This page has moved.');
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(
        page.locator('main').getByRole('link', { name: `Go to ${link.label}` })
      ).toHaveAttribute('href', link.to);
    });

    test.describe('with JavaScript off', () => {
      test.use({ javaScriptEnabled: false });

      test('it still goes to the new page', async ({ page }) => {
        await follow(page, link.from, link);
      });

      test('it still shows the link', async ({ page }) => {
        await stopForwarding(page);
        await page.goto(link.from);

        await expect(
          page
            .locator('main')
            .getByRole('link', { name: `Go to ${link.label}` })
        ).toBeVisible();
      });
    });
  });
}

test('/call-for-papers/ is gone', async ({ page }) => {
  const response = await page.goto('/call-for-papers/');
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Page not found');
});
