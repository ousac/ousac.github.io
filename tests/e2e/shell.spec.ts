// The parts every page shares: skip link, header, phone menu and footer.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import settings from '../../content/settings';
import { mailto } from '../../src/lib/mailto';
import { conferenceRoute, routes } from '../../src/lib/routes';
import { newTab } from '../new-tab';
import { emailSubjects } from './content';
import { doubleTheText, isPhone, fadesToEnd, movingParts } from './helpers';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const headerLinks = [
  { name: 'About', href: routes.about },
  { name: 'Clubs', href: routes.clubs },
  { name: 'Conference', href: conferenceRoute(settings.currentYear) },
  { name: 'Past conferences', href: routes.past },
  { name: 'Sponsor', href: routes.sponsor },
];

const menuButton = (page: Page) =>
  page.getByRole('banner').getByRole('button', { name: 'Menu' });
const mainNav = (page: Page) =>
  page.getByRole('banner').getByRole('navigation', { name: 'Main' });

/** Opens a page with its text twice as large, as a visitor's setting would. */
async function gotoWithDoubleText(page: Page, path: string) {
  await doubleTheText(page);
  await page.goto(path);
}

/** Every open menu link is fully inside a window `width` pixels wide. */
async function expectLinksOnScreen(page: Page, width: number) {
  const links = mainNav(page).getByRole('link');
  await expect(links).toHaveCount(5);
  for (const link of await links.all()) {
    const box = await link.boundingBox();
    expect(box, 'the link is drawn').not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    expect(box!.width).toBeGreaterThan(0);
  }
}

test('the first Tab shows a skip link that moves focus to main', async ({
  page,
}) => {
  await page.goto(routes.about);
  await page.keyboard.press('Tab');

  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();

  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

// What sits on each background: its buttons (see Button.tsx) and plain links.
const ringCases = [
  { tone: 'white', buttons: ['bg-blue'] },
  { tone: 'pale', buttons: ['bg-blue'] },
  { tone: 'gold', buttons: ['bg-ink'] },
  { tone: 'blue', buttons: ['bg-gold'] },
  { tone: 'purple', buttons: ['bg-gold'] },
  { tone: 'ink', buttons: [] },
];

test('the focus ring shows on every background, around links and buttons', async ({
  page,
}) => {
  await page.goto(routes.about);
  // Put one link and each allowed button on every background, first in the page.
  await page.evaluate((cases) => {
    const box = document.createElement('div');
    for (const { tone, buttons } of cases) {
      const section = document.createElement('div');
      section.className = `tone-${tone}`;
      section.dataset.ringTone = tone;
      for (const background of ['', ...buttons]) {
        const link = document.createElement('a');
        link.href = '#';
        link.className = background;
        link.textContent = `${tone} ${background || 'link'}`;
        section.append(link);
      }
      box.append(section);
    }
    document.body.prepend(box);
  }, ringCases);

  const count = ringCases.reduce((sum, c) => sum + 1 + c.buttons.length, 0);
  for (let index = 0; index < count; index++) {
    await page.keyboard.press('Tab');
    const seen = await page.evaluate(() => {
      const luminance = (colour: string) => {
        const [r, g, b] = (colour.match(/[\d.]+/g) ?? [])
          .slice(0, 3)
          .map((n) => {
            const c = Number(n) / 255;
            return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const contrast = (a: string, b: string) => {
        const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
        return (high + 0.05) / (low + 0.05);
      };
      const focused = document.activeElement as HTMLElement;
      const section = focused.closest<HTMLElement>('[data-ring-tone]');
      if (!section) return { name: `not a test link: ${focused.outerHTML}` };
      const style = getComputedStyle(focused);
      const outer = style.outlineColor;
      const inner = style.boxShadow.match(/rgba?\([^)]+\)/)?.[0] ?? '';
      const sectionColour = getComputedStyle(section).backgroundColor;
      const isButton = focused.className !== '';
      return {
        name: focused.textContent,
        outlineWidth: style.outlineWidth,
        // The outer line is what separates the ring from the section.
        ringOnSection: contrast(outer, sectionColour),
        // The inner line touches a button, so it must stand out from it.
        ringOnButton: isButton
          ? contrast(inner, style.backgroundColor)
          : undefined,
      };
    });
    expect(seen.outlineWidth, seen.name).toBe('3px');
    expect(
      seen.ringOnSection,
      `${seen.name}: ring on section`
    ).toBeGreaterThanOrEqual(3);
    if (seen.ringOnButton !== undefined) {
      expect(
        seen.ringOnButton,
        `${seen.name}: ring on button`
      ).toBeGreaterThanOrEqual(3);
    }
  }
});

test('real links show the ring: header badge and footer', async ({ page }) => {
  await page.goto(routes.about);
  await page.keyboard.press('Tab'); // skip link
  await page.keyboard.press('Tab'); // the badge, on the blue header

  const badge = page.getByRole('banner').getByRole('link').first();
  await expect(badge).toBeFocused();
  await expect(badge).toHaveCSS('outline', '3px solid rgb(246, 204, 37)');

  const instagram = page
    .getByRole('contentinfo')
    .getByRole('link', { name: 'Instagram' });
  await instagram.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(instagram).toHaveCSS('outline', '3px solid rgb(246, 204, 37)');
});

for (const path of [routes.home, routes.about, routes.clubs, routes.privacy]) {
  test(`${path} has one main and one header`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('main')).toHaveCount(1);
    await expect(page.getByRole('banner')).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toHaveCount(1);
  });
}

test('header links are in order and point to the right pages', async ({
  page,
}) => {
  await page.goto(routes.about);
  if (isPhone()) await menuButton(page).click();

  const links = mainNav(page).getByRole('link');
  await expect(links).toHaveText(headerLinks.map((link) => link.name));
  for (const [index, link] of headerLinks.entries()) {
    await expect(links.nth(index)).toHaveAttribute('href', link.href);
  }
});

test('the header marks the current page', async ({ page }) => {
  await page.goto(routes.about);
  if (isPhone()) await menuButton(page).click();

  const current = mainNav(page).locator('[aria-current="page"]');
  await expect(current).toHaveText(['About']);
});

// Windows contrast themes choose the colours themselves, and draw a
// see-through line in the text colour unless told otherwise.
test('with a contrast theme, only the current page is underlined in the header', async ({
  page,
}) => {
  test.skip(isPhone(), 'The header shows its links on wider screens.');
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto(routes.about);

  const lines = await mainNav(page)
    .getByRole('link')
    .evaluateAll((links) => {
      const background = getComputedStyle(
        document.querySelector('header')!
      ).backgroundColor;
      return links.map((link) => ({
        current: link.getAttribute('aria-current') === 'page',
        shows: getComputedStyle(link).borderBottomColor !== background,
      }));
    });
  expect(lines).toHaveLength(headerLinks.length);
  for (const { current, shows } of lines) expect(shows).toBe(current);
});

test('every footer link is at least 44px wide and high', async ({ page }) => {
  await page.goto(routes.about);
  for (const link of await page
    .getByRole('contentinfo')
    .getByRole('link')
    .all()) {
    const box = await link.boundingBox();
    const name = (await link.textContent()) ?? '';
    expect(box!.width, name).toBeGreaterThanOrEqual(44);
    expect(box!.height, name).toBeGreaterThanOrEqual(44);
  }
});

test('the footer has social, email and policy links', async ({ page }) => {
  await page.goto(routes.about);
  const footer = page.getByRole('contentinfo');
  const link = (name: string) =>
    footer.getByRole('link', { name, exact: true });

  await expect(link(newTab('Instagram'))).toHaveAttribute(
    'href',
    settings.socials.instagram
  );
  await expect(link(newTab('LinkedIn'))).toHaveAttribute(
    'href',
    settings.socials.linkedin
  );
  await expect(link(newTab('X'))).toHaveAttribute('href', settings.socials.x);
  await expect(link(settings.email)).toHaveAttribute(
    'href',
    mailto(settings.email, emailSubjects.footer)
  );
  await expect(link('Code of conduct')).toHaveAttribute('href', routes.conduct);
  await expect(link('Privacy')).toHaveAttribute('href', routes.privacy);
});

test('the header and footer pass the accessibility check', async ({ page }) => {
  await page.goto(routes.about);
  if (isPhone()) await menuButton(page).click();

  await fadesToEnd(page);
  const results = await new AxeBuilder({ page })
    .withTags(WCAG_TAGS)
    .include('header')
    .include('footer')
    .analyze();
  expect(results.violations).toEqual([]);
});

test.describe('phone menu', () => {
  test.beforeEach(() => {
    test.skip(!isPhone(), 'The menu button only shows on phones.');
  });

  test('opens with Enter, closes with Escape and returns focus', async ({
    page,
  }) => {
    await page.goto(routes.about);
    const button = menuButton(page);
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(mainNav(page)).toBeHidden();

    await button.focus();
    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(mainNav(page).getByRole('link')).toHaveCount(5);

    // Escape works from inside the menu, not only from the button.
    await page.keyboard.press('Tab');
    await expect(mainNav(page).getByRole('link').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(mainNav(page)).toBeHidden();
    await expect(button).toBeFocused();
  });

  test('the button is underlined while the menu is open', async ({ page }) => {
    await page.goto(routes.about);
    const button = menuButton(page);
    await expect(button).toHaveCSS('text-decoration-line', 'none');
    // By keyboard, so the mouse is not over it.
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(button).toHaveCSS('text-decoration-line', 'underline');
    await page.keyboard.press('Escape');
    await expect(button).toHaveCSS('text-decoration-line', 'none');
  });

  test('nothing moves or fades for a visitor who asked for less movement', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(routes.about);
    await menuButton(page).click();
    await expect(mainNav(page)).toBeVisible();
    expect(await movingParts(page)).toEqual([]);
  });

  // Safari does not give a button the focus when it is clicked or tapped, so
  // the key press then belongs to no part of the menu.
  test('closes with Escape when nothing has the focus', async ({ page }) => {
    await page.goto(routes.about);
    const button = menuButton(page);
    await button.click();
    await button.evaluate((element) => element.blur());
    await page.keyboard.press('Escape');

    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(button).toBeFocused();
  });

  test('closes after a tap outside it', async ({ page }) => {
    await page.goto(routes.about);
    const button = menuButton(page);
    await button.tap();
    await expect(mainNav(page)).toBeVisible();
    // The page's title is left of the menu, not under it.
    await page.locator('h1').tap({ position: { x: 5, y: 5 } });

    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(mainNav(page)).toBeHidden();
  });

  test('closes after choosing a link', async ({ page }) => {
    await page.goto(routes.about);
    await menuButton(page).click();
    await mainNav(page).getByRole('link', { name: 'Clubs' }).click();

    await expect(page).toHaveURL(routes.clubs);
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(mainNav(page)).toBeHidden();
  });

  test('closes when focus leaves it', async ({ page }) => {
    await page.goto(routes.about);
    const button = menuButton(page);
    await button.focus();
    await page.keyboard.press('Enter');
    for (let presses = 0; presses < 6; presses++) {
      await page.keyboard.press('Tab'); // five links, then out of the menu
    }
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(mainNav(page)).toBeHidden();

    await button.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Shift+Tab');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  test('closes when the window grows to desktop size', async ({ page }) => {
    await page.goto(routes.about);
    await menuButton(page).click();
    await page.setViewportSize({ width: 1024, height: 800 });
    await expect(mainNav(page).getByRole('link')).toHaveCount(5); // desktop links
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false');
  });

  test('choosing the page you are on closes the menu and keeps focus', async ({
    page,
  }) => {
    await page.goto(routes.about);
    const button = menuButton(page);
    await button.click();
    await mainNav(page).getByRole('link', { name: 'About' }).click();

    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(button).toBeFocused();
  });

  test('stays open, with focus, if opened before JavaScript loads', async ({
    page,
  }) => {
    // Hold back every script, as on a slow phone connection.
    const held: (() => Promise<void>)[] = [];
    let holding = true;
    await page.route('**/*.js', async (route) => {
      if (holding) await new Promise<void>((go) => held.push(async () => go()));
      await route.continue();
    });
    await page.goto(routes.about, { waitUntil: 'commit' });

    const summary = page.getByRole('banner').locator('summary');
    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(mainNav(page).getByRole('link')).toHaveCount(5);

    holding = false;
    await Promise.all(held.map((release) => release()));

    const button = menuButton(page);
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(button).toBeFocused();
    await expect(mainNav(page).getByRole('link')).toHaveCount(5);
  });

  for (const width of [390, 320]) {
    test(`links stay on screen at ${width}px with 200% text`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await gotoWithDoubleText(page, routes.about);
      await menuButton(page).click();
      await expectLinksOnScreen(page, width);
    });
  }

  test('menu items are at least 44px high', async ({ page }) => {
    await page.goto(routes.about);
    const button = menuButton(page);
    await button.click();

    const targets = [button, ...(await mainNav(page).getByRole('link').all())];
    for (const target of targets) {
      const box = await target.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
  });

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('still opens and shows the links', async ({ page }) => {
      await page.goto(routes.about);
      await page.getByRole('banner').getByText('Menu', { exact: true }).click();

      const links = mainNav(page).getByRole('link');
      await expect(links).toHaveText(headerLinks.map((link) => link.name));
      await expect(links.first()).toBeVisible();
    });

    for (const width of [390, 320]) {
      test(`links stay on screen at ${width}px with 200% text`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        await gotoWithDoubleText(page, routes.about);
        await page
          .getByRole('banner')
          .getByText('Menu', { exact: true })
          .click();
        await expectLinksOnScreen(page, width);
      });
    }
  });
});
