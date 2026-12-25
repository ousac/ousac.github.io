// Pages on paper: someone may print the schedule or the way to the venue.
// Browsers leave background colours out, so everything must be dark on white.
import { expect, test, type Page } from '@playwright/test';

import { routes, sitePages } from '../../src/lib/routes';
import { conferences } from './content';

// Letter paper less the browser's usual margins, in CSS pixels.
const PAPER = { width: 720, height: 960 };

test.beforeEach(async ({ page }) => {
  test.skip(
    test.info().project.name !== 'desktop',
    'Paper is the same for every device.'
  );
  await page.setViewportSize(PAPER);
  await page.emulateMedia({ media: 'print' });
});

/** Words that are not in the ink colour, or sit on something other than white. */
const unreadable = (page: Page) =>
  page.evaluate(() => {
    const INK = 'rgb(10, 26, 60)';
    const CLEAR = ['rgb(255, 255, 255)', 'rgba(0, 0, 0, 0)'];
    return [...document.querySelectorAll<HTMLElement>('body *')]
      .filter((element) => element.checkVisibility())
      .filter((element) =>
        [...element.childNodes].some(
          (node) => node.nodeType === 3 && node.textContent?.trim()
        )
      )
      .filter((element) => {
        if (getComputedStyle(element).color !== INK) return true;
        for (let box: Element | null = element; box; box = box.parentElement) {
          if (!CLEAR.includes(getComputedStyle(box).backgroundColor))
            return true;
        }
        return false;
      })
      .map((element) => element.textContent);
  });

for (const address of sitePages(conferences)) {
  test(`${address} prints as dark words on white, without the menus`, async ({
    page,
  }) => {
    await page.goto(address);

    await expect(page.locator('h1')).toBeVisible();
    // The menus, the footer and the court lines.
    for (const part of await page.locator('nav, footer, svg').all()) {
      await expect(part).toBeHidden();
    }
    expect(await unreadable(page)).toEqual([]);
  });
}

test('the top of the homepage takes only the room its words need', async ({
  page,
}) => {
  await page.goto(routes.home);
  const { hero, words } = await page.locator('h1').evaluate((heading) => {
    const section = heading.closest('section')!;
    return {
      hero: section.getBoundingClientRect().height,
      words: heading.parentElement!.getBoundingClientRect().height,
    };
  });
  expect(hero - words).toBeLessThan(120);
});
