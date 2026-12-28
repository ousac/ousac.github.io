// A year's page before and on its conference day, with made-up years: the
// site itself may have no open form, or no year that explains abstracts.
import { prerenderToNodeStream } from 'react-dom/static';
import { text } from 'node:stream/consumers';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ComingView from '@/components/conference/ComingView';
import type { Conference, ConferenceEvent } from '@/lib/content/schema';

import { newTab } from '../new-tab';

// The years and settings the page reads. Each test puts its own in here.
const site = vi.hoisted(() => ({
  conferences: [] as Conference[],
  settings: {
    currentYear: 2027,
    socials: { instagram: 'https://www.instagram.com/example/' },
  },
}));
vi.mock('@/lib/content', () => site);

const conferenceIn = (
  year: number,
  event: Partial<ConferenceEvent> = {}
): Conference => ({
  event: {
    year,
    date: `${year}-03-20`,
    summary: 'A day of talks.',
    registration: { status: 'not-open' },
    abstracts: { status: 'not-open' },
    ...event,
  },
});

/** The page of the first year in `years`, in one state, as HTML. */
async function pageOf(
  years: Conference[],
  phase: 'tba' | 'upcoming' | 'live' = 'upcoming'
) {
  site.conferences = years;
  const { prelude } = await prerenderToNodeStream(
    <ComingView conference={years[0]} phase={phase} />
  );
  // React marks where two pieces of text meet; a visitor sees one text.
  return (await text(prelude)).replaceAll('<!-- -->', '');
}

const section = (html: string, id: string) =>
  html.match(new RegExp(`<section id="${id}"[^]*?</section>`))?.[0] ?? '';
/** The words of the link to an address, if it opens in a new tab. */
const linkTo = (address: string, html: string) =>
  [...html.matchAll(/<a ([^>]*)>(.*?)<\/a>/g)]
    .find(
      ([, tag]) =>
        tag.includes(`href="${address}"`) && tag.includes('target="_blank"')
    )?.[2]
    .replace(/<[^>]+>/g, '');
const hero = (html: string) => html.match(/<section[^]*?<\/section>/)![0];

beforeEach(() => {
  site.settings.currentYear = 2027;
});

describe('forms that are open', () => {
  const open = conferenceIn(2027, {
    registration: {
      status: 'open',
      url: 'https://example.com/register',
      deadline: '2027-03-10',
    },
    abstracts: {
      status: 'open',
      url: 'https://example.com/abstracts',
      deadline: '2027-02-10',
    },
  });

  it('puts a Register button and the deadline in the hero', async () => {
    const html = hero(await pageOf([open]));

    expect(linkTo('https://example.com/register', html)).toBe(
      newTab('Register')
    );
    expect(html).toContain(
      'Register by Wednesday, March 10, 2027, Toronto time.'
    );
    expect(html).not.toContain('Instagram');
  });

  it('puts a Submit an abstract button and the deadline in Present', async () => {
    const html = section(await pageOf([open]), 'present');

    expect(linkTo('https://example.com/abstracts', html)).toBe(
      newTab('Submit an abstract')
    );
    expect(html).toContain(
      'Send it by Wednesday, February 10, 2027, Toronto time.'
    );
    expect(html).not.toContain('not open yet');
  });

  it('invites nobody on the day once the deadlines have passed', async () => {
    const html = await pageOf([open], 'live');

    expect(html).not.toContain('https://example.com/register');
    expect(html).not.toContain('https://example.com/abstracts');
  });
});

describe('how to present', () => {
  const openAbstracts = {
    abstracts: { status: 'open' as const, url: 'https://example.com/a' },
  };

  it('shows a year its own terms, with no other year named', async () => {
    const html = await pageOf([
      conferenceIn(2027, { ...openAbstracts, abstractTerms: 'Send a poster.' }),
      conferenceIn(2026, { abstractTerms: 'Send a page.' }),
    ]);

    expect(section(html, 'present')).toContain('Send a poster.');
    expect(section(html, 'present')).not.toContain('Send a page.');
    expect(section(html, 'present')).not.toContain('This is how it worked');
  });

  it.each(['not-open', 'open', 'closed'] as const)(
    'labels terms from an earlier year with that year while abstracts are %s',
    async (status) => {
      const html = await pageOf([
        conferenceIn(2027, {
          abstracts: { ...openAbstracts.abstracts, status },
        }),
        conferenceIn(2026, { abstractTerms: 'Send a page.' }),
      ]);

      expect(section(html, 'present')).toContain(
        'This is how it worked in 2026.'
      );
      expect(section(html, 'present')).toContain('Send a page.');
    }
  );

  it('keeps the real year when the year between wrote none', async () => {
    site.settings.currentYear = 2028;
    const html = await pageOf([
      conferenceIn(2028),
      conferenceIn(2027),
      conferenceIn(2026, { abstractTerms: 'Send a page.' }),
    ]);

    expect(section(html, 'present')).toContain(
      'This is how it worked in 2026.'
    );
  });

  it('says nothing about terms when no finished year has any', async () => {
    const html = await pageOf([conferenceIn(2027), conferenceIn(2026)]);

    expect(section(html, 'present')).toContain('Present your research');
    expect(section(html, 'present')).not.toContain('This is how it worked');
  });
});
