// A visitor who sets their browser text to 200% on a phone gets larger
// headings, not only larger paragraphs: a heading (the page title included)
// never ends up smaller than the text under it. (That no heading word is split, and nothing scrolls
// sideways, is checked page by page in the other files.)
import { expect, test, type Browser, type Page } from '@playwright/test';

import {
  conferenceRoute,
  routes,
  scheduleRoute,
  speakersRoute,
} from '../../src/lib/routes';
import { conferences } from './content';
import { doubleTheText, isPhone } from './helpers';

const addresses = [
  routes.home,
  routes.about,
  routes.clubs,
  routes.sponsor,
  routes.conferences,
  routes.privacy,
  ...conferences.flatMap(({ event, schedule, speakers }) => [
    conferenceRoute(event.year),
    ...(schedule ? [scheduleRoute(event.year)] : []),
    ...(speakers ? [speakersRoute(event.year)] : []),
  ]),
];

/** The size of every heading, and of the first text that follows each. */
const headingSizes = (page: Page) =>
  page.evaluate(() => {
    const size = (element: Element) =>
      parseFloat(getComputedStyle(element).fontSize);
    return [...document.querySelectorAll('main :is(h1, h2, h3)')]
      .filter((heading) => heading.checkVisibility())
      .map((heading) => {
        // The text it introduces: the next paragraph, list item or table
        // entry in the same section.
        const section = heading.closest('section, li') ?? document.body;
        const body = [...section.querySelectorAll('p, li, dd')].find(
          (text) =>
            heading.compareDocumentPosition(text) &
              Node.DOCUMENT_POSITION_FOLLOWING && !text.contains(heading)
        );
        return {
          text: heading.textContent ?? '',
          size: size(heading),
          bodySize: body ? size(body) : 0,
        };
      });
  });

async function sizesAt(page: Page, address: string) {
  await page.goto(address);
  await expect(page.locator('h1')).toHaveCount(1);
  return headingSizes(page);
}

/**
 * What `read` finds in a second window, `width` pixels wide, of a visitor
 * whose text is set to 200%.
 */
async function withDoubledText<Found>(
  browser: Browser,
  width: number,
  read: (large: Page) => Promise<Found>
): Promise<Found> {
  const context = await browser.newContext({
    viewport: { width, height: 800 },
    baseURL: test.info().project.use.baseURL,
  });
  const large = await context.newPage();
  await doubleTheText(large);
  const found = await read(large);
  await context.close();
  return found;
}

for (const width of [320, 390]) {
  for (const address of addresses) {
    test(`${address} at ${width}px: headings grow with 200% text and stay at least as large as their text`, async ({
      page,
      browser,
    }) => {
      test.skip(!isPhone(), 'Phone sizes run once, in the phone project.');
      // The same clock for both, so both show the same state of the page.
      const now = new Date();
      await page.setViewportSize({ width, height: 800 });
      await page.clock.setFixedTime(now);
      const normal = await sizesAt(page, address);

      const doubled = await withDoubledText(browser, width, async (large) => {
        await large.clock.setFixedTime(now);
        return sizesAt(large, address);
      });

      expect(normal.length).toBeGreaterThan(0);
      expect(doubled.map(({ text }) => text)).toEqual(
        normal.map(({ text }) => text)
      );
      const notLarger = doubled
        .filter((heading, index) => heading.size <= normal[index].size)
        .map(({ text, size }) => `${text} (${size}px)`);
      expect(notLarger).toEqual([]);

      const smallerThanBody = doubled
        .filter(({ size, bodySize }) => size < bodySize)
        .map(
          ({ text, size, bodySize }) =>
            `${text} (${size}px, over ${bodySize}px text)`
        );
      expect(smallerThanBody).toEqual([]);
    });
  }
}

test('the gold band and the club names grow with 200% text on a small phone', async ({
  page,
  browser,
}) => {
  const sizes = async (target: Page) => {
    await target.goto(routes.home);
    return target.evaluate(() => {
      const size = (selector: string) =>
        parseFloat(
          getComputedStyle(document.querySelector(selector)!).fontSize
        );
      return { band: size('.tone-gold h2'), club: size('#clubs li h3') };
    });
  };
  await page.setViewportSize({ width: 320, height: 800 });
  const normal = await sizes(page);

  const doubled = await withDoubledText(browser, 320, sizes);

  expect(doubled.band).toBeGreaterThan(normal.band * 1.25);
  expect(doubled.club).toBeGreaterThan(normal.club * 1.25);
  // Body text is 17px, so 34px at 200%.
  expect(doubled.club).toBeGreaterThanOrEqual(34);
});
