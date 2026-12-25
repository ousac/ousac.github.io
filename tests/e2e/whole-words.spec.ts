// A visitor with their text set to 200%, on a phone or a tablet, must still get
// whole words: no word on any page is cut in two across lines, in any state
// of the conference date. The pages are those in the sitemap, so a new year
// is checked without being listed here.
import { expect, test } from '@playwright/test';

import { sitePages } from '../../src/lib/routes';
import { conferences } from './content';
import { doubleTheText, splitWords, states, waitForState } from './helpers';

for (const width of [320, 390, 768, 1024]) {
  for (const { name, now } of states) {
    test(`at ${width}px with 200% text, ${name}, no word is split on any page`, async ({
      page,
    }) => {
      test.skip(
        test.info().project.name !== (width < 768 ? 'phone' : 'desktop'),
        'Each size runs once.'
      );
      test.setTimeout(120_000);
      await page.setViewportSize({ width, height: 800 });
      await page.clock.setFixedTime(now);
      await doubleTheText(page);

      const split: string[] = [];
      for (const address of sitePages(conferences)) {
        await page.goto(address);
        await waitForState(page, now);
        await page.evaluate(() => document.fonts.ready);

        const found = await splitWords(page);
        split.push(...found.map((word) => `${address}: ${word}`));
      }
      expect(split).toEqual([]);
    });
  }
}
