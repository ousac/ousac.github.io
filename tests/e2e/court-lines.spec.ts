// The court lines in the blue block at the top of the pages: they draw
// themselves in on the leading pages. On wide screens they are beside the
// words; on phones they are dimmed, behind words that stay easy to read.
import { expect, test, type Page } from '@playwright/test';

import settings from '../../content/settings';
import { conferenceRoute, routes, sitePages } from '../../src/lib/routes';
import { conferences, currentConference } from './content';
import {
  doubleTheText,
  hero,
  movingParts,
  sidewaysScroll,
  states,
  waitForState,
} from './helpers';

// Tablets and computers: the lines are beside the words.
const WIDE = [768, 1024, 1366, 1440, 1920];
// Phones, upright and on their side: the lines are behind the words.
const PHONES = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 667, height: 375 },
];

const drawnPages = [
  routes.home,
  routes.conferences,
  ...conferences.map(({ event }) => conferenceRoute(event.year)),
];
// The pages of only text have no court lines.
const textPages: string[] = [routes.privacy, routes.conduct];
const stillPages = sitePages(conferences).filter(
  (address) => !drawnPages.includes(address) && !textPages.includes(address)
);
const changingPages = [
  routes.home,
  routes.conferences,
  conferenceRoute(settings.currentYear),
];

const courtLines = (page: Page) => hero(page).locator('svg').first();

/** How the browser shows each line now, and how long it takes to draw it. */
const linesOf = (page: Page) =>
  courtLines(page).evaluate((svg) =>
    [...svg.querySelectorAll('path, circle')].map((line) => {
      const style = getComputedStyle(line);
      const isDrawn = style.animationName !== 'none';
      return {
        // A line that is being drawn is a dash; a finished one is solid.
        isWhole: style.strokeDasharray === 'none',
        seconds: isDrawn
          ? parseFloat(style.animationDelay) +
            parseFloat(style.animationDuration)
          : 0,
      };
    })
  );

/** Every line is there in full and none is drawn in. */
async function expectStillLines(page: Page) {
  const lines = await linesOf(page);
  expect(lines.length).toBeGreaterThan(0);
  for (const line of lines) {
    expect(line).toEqual({ isWhole: true, seconds: 0 });
  }
}

async function expectWholeAtTheEnd(page: Page) {
  // Not fadesToEnd: that one needs a page with JavaScript.
  await expect
    .poll(async () => {
      const lines = await linesOf(page);
      return lines.length > 0 && lines.every(({ isWhole }) => isWhole);
    })
    .toBe(true);
}

for (const address of drawnPages) {
  test(`the lines on ${address} take at least 2 seconds and end up whole`, async ({
    page,
  }) => {
    await page.goto(address);
    const seconds = (await linesOf(page)).map((line) => line.seconds);
    expect(Math.min(...seconds)).toBeGreaterThan(0);
    expect(Math.max(...seconds)).toBeGreaterThanOrEqual(2);
    await expectWholeAtTheEnd(page);
  });

  test(`the lines on ${address} are there at once with less movement asked for`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(address);
    await expectStillLines(page);
    expect(await movingParts(page)).toEqual([]);
  });
}

for (const address of stillPages) {
  test(`the lines on ${address} are there at once`, async ({ page }) => {
    await page.goto(address);
    await expectStillLines(page);
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the lines end up whole', async ({ page }) => {
    await page.goto(routes.home);
    await expectWholeAtTheEnd(page);
  });
});

test('the lines are not drawn again after printing', async ({ page }) => {
  await page.goto(routes.home);
  await expectWholeAtTheEnd(page);
  await page.emulateMedia({ media: 'print' });
  await expect(courtLines(page)).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  await expect(courtLines(page)).toBeVisible();
  expect((await linesOf(page)).every(({ isWhole }) => isWhole)).toBe(true);
});

for (const address of [
  routes.home,
  conferenceRoute(currentConference.event.year),
]) {
  for (const { name, now } of states) {
    test(`the lines on ${address} are not drawn again when the page changes, ${name}`, async ({
      page,
      request,
    }) => {
      const phaseIn = (html: string) => /data-phase="(\w+)"/.exec(html)![1];
      const builtPhase = phaseIn(await (await request.get(address)).text());

      await page.clock.setFixedTime(now);
      await page.goto(address);
      await waitForState(page, now);
      const phase = phaseIn(await page.content());
      test.skip(phase === builtPhase, 'The page was built in this state.');

      await expectStillLines(page);
    });
  }
}

/** Words in the hero that are over the court lines or the space they fill. */
const wordsOverLines = (page: Page) =>
  hero(page).evaluate((section) => {
    const lines = section.querySelector('svg')!.getBoundingClientRect();
    const texts = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
    const over: string[] = [];
    for (let text = texts.nextNode(); text; text = texts.nextNode()) {
      // Words for screen readers only are not on the screen.
      if (text.parentElement!.closest('.sr-only')) continue;
      const range = document.createRange();
      range.selectNodeContents(text);
      // One of the lines runs the whole height of the hero.
      if ([...range.getClientRects()].some((box) => box.right > lines.left)) {
        over.push(text.textContent ?? '');
      }
    }
    return over;
  });

async function expectNoWordsOverLines(page: Page) {
  for (const width of WIDE) {
    await page.setViewportSize({ width, height: 800 });
    expect(await wordsOverLines(page), `at ${width}px`).toEqual([]);
  }
}

/**
 * Words and buttons in the hero that would be hard to see where a court line
 * passes behind them. Every line counts, wherever it is now, so the answer
 * does not depend on how long the words are.
 */
const lostOnLines = (page: Page) =>
  hero(page).evaluate((section) => {
    // The browser turns any way of writing a colour into red, green and blue.
    const pen = document
      .createElement('canvas')
      .getContext('2d', { willReadFrequently: true })!;
    const rgba = (colour: string) => {
      pen.clearRect(0, 0, 1, 1);
      pen.fillStyle = colour;
      pen.fillRect(0, 0, 1, 1);
      return [...pen.getImageData(0, 0, 1, 1).data];
    };
    const isSolid = (colour: string) => rgba(colour)[3] === 255;
    // As WCAG 2.2 defines them.
    const luminance = (colour: string) => {
      const [red, green, blue] = rgba(colour).map((part) => {
        const share = part / 255;
        return share <= 0.04045
          ? share / 12.92
          : ((share + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    };
    const contrast = (one: string, other: string) => {
      const [dark, light] = [luminance(one), luminance(other)].sort(
        (a, b) => a - b
      );
      return (light + 0.05) / (dark + 0.05);
    };

    const behind = [
      getComputedStyle(section).backgroundColor,
      ...[...section.querySelector('svg')!.querySelectorAll('g')].map(
        (lines) => getComputedStyle(lines).stroke
      ),
    ];
    const lost: string[] = [];
    const check = (
      what: string | null,
      colour: string,
      on: string[],
      least: number
    ) => {
      for (const other of on) {
        const found = contrast(colour, other);
        if (found < least) {
          lost.push(`${what}: ${colour} on ${other} is ${found.toFixed(2)}`);
        }
      }
    };

    const texts = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
    for (let text = texts.nextNode(); text; text = texts.nextNode()) {
      const parent = text.parentElement!;
      if (parent.closest('.sr-only')) continue;
      // Its own solid background, if it has one, hides the lines.
      let box = parent;
      while (
        box !== section &&
        !isSolid(getComputedStyle(box).backgroundColor)
      ) {
        box = box.parentElement!;
      }
      check(
        text.textContent,
        getComputedStyle(parent).color,
        box === section ? behind : [getComputedStyle(box).backgroundColor],
        4.5
      );
    }
    for (const link of section.querySelectorAll('a')) {
      const { borderTopColor, backgroundColor } = getComputedStyle(link);
      const edge = isSolid(borderTopColor) ? borderTopColor : backgroundColor;
      // A link that does not look like a button has no edge to see.
      if (isSolid(edge)) check(link.textContent, edge, behind, 3);
    }
    return lost;
  });

async function expectReadableOverLines(page: Page) {
  for (const size of PHONES) {
    await page.setViewportSize(size);
    const at = `at ${size.width}px`;
    expect(await lostOnLines(page), at).toEqual([]);
    expect(await sidewaysScroll(page), at).toBeLessThanOrEqual(0);
    // No room is kept for the court above the title.
    const above = await hero(page).evaluate(
      (section) =>
        section.querySelector('h1')!.getBoundingClientRect().top -
        section.getBoundingClientRect().top
    );
    expect(above, at).toBeLessThan(80);
  }
}

test.describe('words and court lines', () => {
  test.beforeEach(() => {
    test.skip(
      test.info().project.name !== 'desktop',
      'It sets its own screen sizes.'
    );
  });

  for (const address of [...drawnPages, ...stillPages]) {
    const moments = changingPages.includes(address)
      ? states
      : [{ name: 'today', now: new Date() }];
    for (const { name, now } of moments) {
      test(`${address}, ${name}: beside each other, and readable on phones`, async ({
        page,
      }) => {
        await page.clock.setFixedTime(now);
        await page.goto(address);
        await waitForState(page, now);
        await expectNoWordsOverLines(page);
        await expectReadableOverLines(page);
      });
    }

    test(`${address}: the same with a very long title and large text`, async ({
      page,
    }) => {
      await doubleTheText(page);
      await page.goto(address);
      await page.locator('h1').evaluate((heading) => {
        heading.textContent =
          'The Ontario Universities Sports Analytics Conference for Undergraduates and Telecommunications';
      });
      await expectNoWordsOverLines(page);
      await expectReadableOverLines(page);
    });
  }
});

test('the buttons work while the lines are drawn', async ({ page }) => {
  await page.goto(routes.home);
  const button = hero(page).getByRole('link').first();
  // What a finger or the mouse would touch is the button, not the lines.
  expect(
    await button.evaluate((link) => {
      const box = link.getBoundingClientRect();
      const touched = document.elementFromPoint(
        box.x + box.width / 2,
        box.y + box.height / 2
      );
      return link.contains(touched);
    })
  ).toBe(true);
});
