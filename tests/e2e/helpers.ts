// Moments and checks shared by the browser tests.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

import { getConferencePhase } from '../../src/lib/conference-phase';
import { conferenceRoute } from '../../src/lib/routes';
import { conferences, contentTexts, currentConference } from './content';

const { date } = currentConference.event;

/** About midday in Toronto, `days` after `day` (YYYY-MM-DD). */
export function middayAfter(day: string, days: number): Date {
  // 17:00 UTC is noon or 1 pm in Toronto, depending on the season.
  const midday = new Date(`${day}T17:00:00Z`);
  midday.setUTCDate(midday.getUTCDate() + days);
  return midday;
}

/**
 * The states the site goes through around the current year's conference, as
 * moments to open a page at.
 */
export const states = date
  ? [
      { name: 'the day before the conference', now: middayAfter(date, -1) },
      { name: 'on the conference day', now: middayAfter(date, 0) },
      { name: 'the day after the conference', now: middayAfter(date, 1) },
    ]
  : [{ name: 'with no date announced', now: new Date() }];

export const h1 = (page: Page) => page.getByRole('heading', { level: 1 });
export const main = (page: Page) => page.locator('main');
/** The blue block at the top of a page. */
export const hero = (page: Page) =>
  page.locator('section').filter({ has: page.locator('h1') });

/** True for the tests' phone-sized browser (see playwright.config.ts). */
export const isPhone = () => test.info().project.name === 'phone';

/**
 * Waits until the browser has taken this part of the page over, so a test
 * cannot pass on the built page alone. React marks the elements it has taken
 * over; the built page has no marks.
 */
export async function expectTakenOver(part: Locator) {
  await expect
    .poll(() =>
      part.evaluate((element) =>
        Object.keys(element).some((key) => key.startsWith('__react'))
      )
    )
    .toBe(true);
}

/**
 * Opens a page, at `now` if given, and waits until the browser has taken it
 * over. Returns the errors the browser reports, then and later.
 */
export async function open(page: Page, address: string, now?: Date) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  if (now) await page.clock.setFixedTime(now);
  await page.goto(address);
  await expectTakenOver(h1(page));
  return errors;
}

/**
 * Moves the clock to `now` and shows the tab again, as when a visitor comes
 * back to a page they left open. The page then looks at the date again.
 */
export async function comeBackAt(page: Page, now: Date) {
  await page.clock.setFixedTime(now);
  await page.evaluate(() =>
    document.dispatchEvent(new Event('visibilitychange'))
  );
}

/** Waits until nothing is fading any more: half-faded words look too pale. */
export const fadesToEnd = (page: Page) =>
  page.waitForFunction(() =>
    document.getAnimations().every(({ playState }) => playState !== 'running')
  );

/**
 * What axe finds wrong on the page as it is now, in short. The rules are
 * WCAG 2.2 AA and axe's best practices, with none switched off.
 */
export async function accessibilityProblems(page: Page) {
  await fadesToEnd(page);
  const { violations } = await new AxeBuilder({ page })
    .withTags([
      'wcag2a',
      'wcag2aa',
      'wcag21a',
      'wcag21aa',
      'wcag22aa',
      'best-practice',
    ])
    .analyze();
  return violations.map(({ id, help, nodes }) => ({
    rule: id,
    help,
    where: nodes.map((node) => node.html),
  }));
}

/**
 * Waits until the browser has taken the page over and every part that
 * follows the conference date shows its state for `now`.
 */
export async function waitForState(page: Page, now: Date) {
  // React marks the elements it has taken over; the built page has no marks.
  await page.waitForFunction(() => {
    const heading = document.querySelector('h1');
    return (
      heading !== null &&
      Object.keys(heading).some((key) => key.startsWith('__react'))
    );
  });
  // It marks the page before it switches the parts that follow the date.
  // A year's own page follows that year's date; the others, the current one's.
  const { pathname } = new URL(page.url());
  const { event } =
    conferences.find(
      (conference) => conferenceRoute(conference.event.year) === pathname
    ) ?? currentConference;
  const phase = getConferencePhase(event.date, now);
  await expect(
    page.locator(`[data-phase]:not([data-phase="${phase}"])`)
  ).toHaveCount(0);
}

/**
 * Shows pages as a visitor with their browser text set to 200% sees them.
 * Call it before opening the page.
 */
export async function doubleTheText(page: Page) {
  await page.route(
    (url) => url.pathname.endsWith('/'),
    async (route) => {
      // Only the page itself. Next.js also fetches linked pages ahead of
      // time; those are left alone.
      if (!route.request().isNavigationRequest()) return route.fallback();
      const response = await route.fetch();
      const html = (await response.text()).replace(
        '</head>',
        '<style>html { font-size: 200% }</style></head>'
      );
      await route.fulfill({ response, body: html });
    }
  );
}

/**
 * The text of a part of the page without what students wrote in content/, to
 * check what the site itself says. (A summary may well say "coming soon".)
 */
export async function ownWords(part: Locator): Promise<string> {
  const oneLine = (text: string) => text.replace(/\s+/g, ' ');
  const texts = contentTexts
    .map(oneLine)
    .filter((text) => text.length > 3)
    .sort((a, b) => b.length - a.length);
  return texts.reduce(
    (rest, text) => rest.replaceAll(text, ' '),
    oneLine((await part.textContent()) ?? '')
  );
}

/** Everything on the page that would move or fade, as it is now. */
export const movingParts = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('*')]
      .filter((element) => {
        const style = getComputedStyle(element);
        return (
          style.scrollBehavior === 'smooth' ||
          style.animationName !== 'none' ||
          style.transitionDuration
            .split(',')
            .some((time) => parseFloat(time) > 0)
        );
      })
      .map((element) => element.outerHTML.slice(0, 100))
  );

/** How far the page can be scrolled sideways, in pixels. */
export const sidewaysScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

/**
 * A line may end at a space, or after a hyphen or a slash, so each part is a
 * word. A web address is one word.
 */
const WORD = /\S+:\/\/\S+|[^\s/-]+[/-]?/g;

/**
 * Every word a visitor can see, inside `within`, that is split across two
 * lines in the middle of the word.
 *
 * The site's own words must always stay whole. A word in a text from content/
 * (a surname, an email address) can be too long for any layout, so it may be
 * split when it is wider than the page's whole text column, or, over ten
 * letters, wider than the column it sits in.
 */
export const splitWords = (page: Page, within = 'body') =>
  page.evaluate(
    ({ within, contentTexts, wordPattern }) => {
      // How wide a line of text can be inside an element.
      const lineWidth = (element: Element) => {
        const style = getComputedStyle(element);
        return (
          element.clientWidth -
          parseFloat(style.paddingLeft) -
          parseFloat(style.paddingRight)
        );
      };
      // The widest of all: the screen less the page's edges.
      const probe = document.createElement('div');
      probe.style.paddingInline = 'var(--spacing-edge)';
      document.body.append(probe);
      const widest = lineWidth(probe);
      probe.remove();

      const split = new Set<string>();
      const texts = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT
      );
      for (let text = texts.nextNode(); text; text = texts.nextNode()) {
        const parent = text.parentElement;
        if (!parent?.closest(within)) continue;
        if (!parent.checkVisibility({ visibilityProperty: true })) continue;
        for (const found of (text.textContent ?? '').matchAll(
          new RegExp(wordPattern, 'g')
        )) {
          const range = document.createRange();
          range.setStart(text, found.index);
          range.setEnd(text, found.index + found[0].length);
          // A word on one line is one box; a split word is two or more.
          const boxes = [...range.getClientRects()];
          if (boxes.length < 2) continue;

          // Part of a longer content text, or around a short one: a name in
          // "Ada Okafor (Toronto FC)".
          const word = found[0].replace(/^[("]+|[)",.]+$/g, '');
          const shown = text.textContent!.trim();
          const isFromContent = contentTexts.some(
            (written) =>
              written.includes(word) &&
              (written.includes(shown) || shown.includes(written))
          );
          if (isFromContent) {
            let block: Element = parent;
            while (getComputedStyle(block).display === 'inline') {
              block = block.parentElement!;
            }
            const room = word.length > 10 ? lineWidth(block) : widest;
            const width = boxes.reduce((sum, box) => sum + box.width, 0);
            if (width > room) continue;
          }
          split.add(found[0]);
        }
      }
      return [...split];
    },
    {
      within,
      contentTexts,
      wordPattern: WORD.source,
    }
  );

/** As `splitWords`, in headings only: page and section titles, and names. */
export const brokenHeadingWords = (page: Page) =>
  splitWords(page, 'main :is(h1, h2, h3, h4)');

/**
 * Keeps a forwarding page on screen so it can be looked at: the first page
 * opens as usual, and the move to the next one is answered with "nothing
 * here", which leaves the browser where it is. Call it before opening the
 * page.
 */
export async function stopForwarding(page: Page) {
  let opened = false;
  await page.route('**/*', async (route) => {
    if (!route.request().isNavigationRequest()) return route.fallback();
    if (opened) return route.fulfill({ status: 204 });
    opened = true;
    return route.fallback();
  });
}

/** Stand-alone links and buttons shorter than 44px. */
export const shortTargets = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('main a, main button')]
      // A link inside a sentence may be as short as its line of text.
      .filter((target) => getComputedStyle(target).display !== 'inline')
      // Not the buttons of the photo viewer while it is closed.
      .filter((target) => target.checkVisibility())
      .filter((target) => target.getBoundingClientRect().height < 44)
      .map((target) => target.textContent)
  );
