// Every link from one page of the site to another must lead somewhere: the
// page exists, its address ends in a slash, and a #section is really on it.
//
// Pages change with the conference date, so every page is opened before, on
// and after the day. The pages are found in out/, so a new page is checked
// without being listed here.
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';

import { expect, test } from '@playwright/test';

import settings from '../../content/settings';
import { oldLinks } from '../../src/lib/old-links';
import { conferences } from './content';
import { states, waitForState } from './helpers';

const OUT = path.join(__dirname, '../../out');

const forwards = oldLinks(conferences, settings.currentYear);
const forwardingPages = new Set(forwards.map(({ from }) => from));

/** The address of every page in out/, such as /conference/2026/. */
function builtPages(folder = OUT): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) {
      // _next and _not-found are Next.js's own; 404 is opened another way.
      return /^(_|404$)/.test(entry.name) ? [] : builtPages(file);
    }
    if (entry.name !== 'index.html') return [];
    const address = path.relative(OUT, folder).split(path.sep).join('/');
    return [address ? `/${address}/` : '/'];
  });
}

const allPages = builtPages();
const NOT_FOUND = '/no-such-page/';

type FoundLink = { from: string; path: string; hash: string };

/** True for a real file in out/, such as a picture. A folder is not a file. */
const isBuiltFile = (address: string) =>
  statSync(path.join(OUT, address), { throwIfNoEntry: false })?.isFile() ??
  false;

/**
 * True when a link leads nowhere. `idsOn` has the ids found on every page
 * that was opened, by address.
 */
function leadsNowhere(
  { path: target, hash }: FoundLink,
  idsOn: Map<string, string[]>
): boolean {
  if (forwardingPages.has(target)) return true; // link to the new page instead
  const ids = idsOn.get(target);
  // Not a page (which always ends in a slash): it must be a file such as a
  // picture, and a file has no #sections.
  if (!ids) return !isBuiltFile(target) || hash !== '';
  return hash !== '' && !ids.includes(hash);
}

test('the pages in out/ were found', () => {
  expect(allPages).toContain('/');
  expect(allPages).toContain('/sponsor/');
  for (const { from } of forwards) expect(allPages).toContain(from);
});

test('a link to a page without its last slash, or to nothing, is reported', () => {
  const idsOn = new Map([['/members/', ['clubs']]]);
  const link = (target: string, hash = '') => ({
    from: '/',
    path: target,
    hash,
  });

  // /members is a folder in out/, not a file: the live server would have
  // to send the visitor on to /members/.
  expect(leadsNowhere(link('/members'), idsOn)).toBe(true);
  expect(leadsNowhere(link('/no-such-page/'), idsOn)).toBe(true);
  expect(leadsNowhere(link('/img/no-such-picture.webp'), idsOn)).toBe(true);
  expect(leadsNowhere(link('/members/', 'no-such-section'), idsOn)).toBe(true);
  expect(leadsNowhere(link(forwards[0].from), idsOn)).toBe(true);

  expect(leadsNowhere(link('/members/'), idsOn)).toBe(false);
  expect(leadsNowhere(link('/members/', 'clubs'), idsOn)).toBe(false);
  expect(leadsNowhere(link('/img/ousac-logo.webp'), idsOn)).toBe(false);
});

for (const { name, now } of states) {
  test(`${name}, every link between pages leads somewhere, and only links to other websites open a new tab`, async ({
    page,
  }) => {
    test.skip(
      test.info().project.name !== 'desktop',
      'The links are the same on a phone; one run is enough.'
    );
    test.setTimeout(120_000);
    await page.clock.setFixedTime(now);

    const idsOn = new Map<string, string[]>();
    const links: FoundLink[] = [];
    const wrongTab: string[] = [];

    // Forwarding pages leave at once, so they are not opened; where they
    // go is checked in old-links.spec.ts and as a link below.
    const opened = allPages.filter((address) => !forwardingPages.has(address));
    for (const address of [...opened, NOT_FOUND]) {
      await page.goto(address);
      await waitForState(page, now);

      const found = await page.evaluate(() => ({
        ids: [...document.querySelectorAll('[id]')].map(({ id }) => id),
        // Another website: a new tab, and words that say so. Else neither.
        wrongTab: [...document.querySelectorAll<HTMLAnchorElement>('a[href]')]
          .filter((link) => {
            const leaves =
              /^https?:$/.test(link.protocol) &&
              link.origin !== location.origin;
            return (
              (link.target === '_blank') !== leaves ||
              link.textContent.endsWith('(opens in a new tab)') !== leaves
            );
          })
          .map((link) => link.href),
        links: [...document.querySelectorAll('a[href]')]
          .map((link) => new URL((link as HTMLAnchorElement).href))
          .filter((url) => url.origin === location.origin)
          .map((url) => ({
            path: url.pathname,
            hash: decodeURIComponent(url.hash.slice(1)),
          })),
      }));
      idsOn.set(address, found.ids);
      wrongTab.push(...found.wrongTab.map((href) => `${address}: ${href}`));
      links.push(...found.links.map((link) => ({ from: address, ...link })));
    }
    for (const { from, to } of forwards) {
      // Their #sections come and go with the date: see old-links.spec.ts.
      links.push({ from, path: to.split('#')[0], hash: '' });
    }

    expect(links.length).toBeGreaterThan(allPages.length);
    const broken = links
      .filter((link) => leadsNowhere(link, idsOn))
      .map(
        ({ from, path: target, hash }) =>
          `${from} links to ${target}${hash && `#${hash}`}`
      );
    expect([...new Set(broken)]).toEqual([]);
    // A link that is wrong here should be written with SiteLink.
    expect([...new Set(wrongTab)]).toEqual([]);
  });
}
