// The homepage hero in each state, and the switch between them, checked
// without a browser. The built site only ever holds this year's content, so
// the other cases (schedule ready, archive ready, registration open) are here.
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import DateComingHero from '@/components/home/DateComingHero';
import LiveHero from '@/components/home/LiveHero';
import PastHero from '@/components/home/PastHero';
import UpcomingHero from '@/components/home/UpcomingHero';
import PhaseSwitch from '@/components/PhaseSwitch';
import type { ConferenceEvent } from '@/lib/content/schema';
import type { Archive, Conference } from '@/lib/content/schema';
import { highlightsOf, recordedTalksYear } from '@/lib/home';
import { listInWords, numberInWords, withFullStop } from '@/lib/words';

import { newTab } from '../new-tab';
import { textOf } from './fixtures';

const html = (element: ReactElement) => renderToStaticMarkup(element);

// Outside the built site, next/link drops the last slash of an internal
// address. Put it back so the tests read like the real pages.
const withLastSlash = (href: string) =>
  href.startsWith('/') ? href.replace(/^([^#]*[^/#])(#.*)?$/, '$1/$2') : href;

/** The links in the order a visitor meets them, as "text -> address". */
const linksOf = (element: ReactElement) =>
  [...html(element).matchAll(/<a [^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/g)].map(
    ([, href, content]) =>
      `${content.replace(/<[^>]+>/g, '')} -> ${withLastSlash(href)}`
  );

const INSTAGRAM = 'https://www.instagram.com/example/';

const event: ConferenceEvent = {
  year: 2027,
  date: '2027-03-20',
  city: 'Toronto',
  summary: 'A day of talks.',
  registration: { status: 'not-open' },
  abstracts: { status: 'not-open' },
};

describe('UpcomingHero', () => {
  it('leads with the date and place, and says registration has not opened', () => {
    const hero = <UpcomingHero event={event} talksYear={2026} />;
    expect(html(hero)).toContain(
      'Ontario’s student sports analytics conference</h1>'
    );
    expect(textOf(hero)).toContain('Saturday, March 20, 2027 Toronto, Ontario');
    expect(textOf(hero)).toContain(
      'Hear from industry professionals, see student research and meet people who work in sports analytics.'
    );
    expect(textOf(hero)).toContain('Registration has not opened yet.');
    expect(linksOf(hero)).toEqual([
      'See conference details -> /conference/2027/',
      'Watch the 2026 talks -> /conference/2026/#highlights',
    ]);
  });

  it('puts Register first when registration is open, then the details', () => {
    const hero = (
      <UpcomingHero
        event={{
          ...event,
          registration: { status: 'open', url: 'https://example.com/form' },
        }}
        talksYear={2026}
      />
    );
    // Two buttons at most: last year's talks give way to this year's details.
    expect(linksOf(hero)).toEqual([
      `${newTab('Register')} -> https://example.com/form`,
      'See conference details -> /conference/2027/',
    ]);
    expect(textOf(hero)).not.toContain('Registration has not opened yet.');
    expect(textOf(hero)).not.toContain('Registration is closed.');
  });

  it('invites research instead of last year’s talks while abstracts are open', () => {
    const abstracts = {
      status: 'open' as const,
      url: 'https://example.com/abstracts',
    };
    expect(
      linksOf(<UpcomingHero event={{ ...event, abstracts }} talksYear={2026} />)
    ).toEqual([
      'See conference details -> /conference/2027/',
      'Present your research -> /conference/2027/#present',
    ]);
    // With registration open as well there are still two buttons.
    const registration = {
      status: 'open' as const,
      url: 'https://example.com/form',
    };
    expect(
      linksOf(
        <UpcomingHero
          event={{ ...event, abstracts, registration }}
          talksYear={2026}
        />
      )
    ).toEqual([
      `${newTab('Register')} -> https://example.com/form`,
      'Present your research -> /conference/2027/#present',
    ]);
  });

  it('brings last year’s talks back once abstracts close', () => {
    const abstracts = {
      status: 'closed' as const,
      url: 'https://example.com/abstracts',
    };
    expect(
      linksOf(<UpcomingHero event={{ ...event, abstracts }} talksYear={2026} />)
    ).toEqual([
      'See conference details -> /conference/2027/',
      'Watch the 2026 talks -> /conference/2026/#highlights',
    ]);
  });

  it('says when registration has closed', () => {
    const hero = (
      <UpcomingHero
        event={{
          ...event,
          // A closed form may keep its old link; it is no longer offered.
          registration: { status: 'closed', url: 'https://example.com/form' },
        }}
        talksYear={2026}
      />
    );
    expect(textOf(hero)).toContain('Registration is closed.');
    expect(linksOf(hero)[0]).toBe(
      'See conference details -> /conference/2027/'
    );
    expect(html(hero)).not.toContain('https://example.com/form');
  });

  it('leaves out the place when the city is not set', () => {
    const hero = (
      <UpcomingHero event={{ ...event, city: undefined }} talksYear={2026} />
    );
    expect(textOf(hero)).toContain('Saturday, March 20, 2027');
    expect(textOf(hero)).not.toContain('Ontario ');
    expect(textOf(hero)).not.toContain(', Ontario');
  });

  it('leaves out the talks button when no earlier year has recordings', () => {
    expect(linksOf(<UpcomingHero event={event} />)).toEqual([
      'See conference details -> /conference/2027/',
    ]);
  });
});

describe('LiveHero', () => {
  it('links to the schedule when there is one', () => {
    const hero = <LiveHero event={event} hasSchedule />;
    expect(html(hero)).toContain('OUSAC 2027 is today</h1>');
    expect(textOf(hero)).toContain(
      'Doors, talks and breaks are all listed in Toronto time.'
    );
    expect(linksOf(hero)).toEqual([
      'See today’s schedule -> /conference/2027/schedule/',
    ]);
  });

  it('links to the conference details when there is no schedule', () => {
    const hero = <LiveHero event={event} hasSchedule={false} />;
    expect(html(hero)).toContain('OUSAC 2027 is today</h1>');
    expect(textOf(hero)).not.toContain('Toronto time');
    expect(linksOf(hero)).toEqual([
      'See conference details -> /conference/2027/',
    ]);
  });
});

describe('PastHero', () => {
  const past = (hasRecordings: boolean, hasPhotos: boolean) => (
    <PastHero
      year={2027}
      date="2027-03-20"
      hasRecordings={hasRecordings}
      hasPhotos={hasPhotos}
      newsUrl={INSTAGRAM}
    />
  );
  const highlights = [
    'See OUSAC 2027 highlights -> /conference/2027/#highlights',
    `${newTab('Get news about next year')} -> ${INSTAGRAM}`,
  ];

  it('offers recordings and photos when both are ready', () => {
    const hero = past(true, true);
    expect(html(hero)).toContain('Thanks for coming to OUSAC 2027</h1>');
    expect(textOf(hero)).toContain('Talks and photos');
    expect(textOf(hero)).toContain(
      'Missed it, or want to see a talk again? Recordings and photos from the day are here.'
    );
    expect(linksOf(hero)).toEqual(highlights);
  });

  it('promises only photos when there are no recordings', () => {
    const hero = past(false, true);
    expect(textOf(hero)).toContain('Saturday, March 20, 2027');
    expect(textOf(hero)).toContain('Photos from the day are here.');
    expect(textOf(hero)).not.toContain('Talks and photos');
    expect(textOf(hero)).not.toMatch(/recordings/i);
    expect(textOf(hero)).not.toContain('see a talk again');
    expect(linksOf(hero)).toEqual(highlights);
  });

  it('promises only recordings when there are no photos', () => {
    const hero = past(true, false);
    expect(textOf(hero)).toContain('Saturday, March 20, 2027');
    expect(textOf(hero)).toContain(
      'Missed it, or want to see a talk again? Recordings are here.'
    );
    expect(textOf(hero)).not.toContain('Talks and photos');
    expect(textOf(hero)).not.toMatch(/photos/i);
    expect(linksOf(hero)).toEqual(highlights);
  });

  it('says both are coming and links to earlier years when there is neither', () => {
    const hero = past(false, false);
    expect(html(hero)).toContain('Thanks for coming to OUSAC 2027</h1>');
    expect(textOf(hero)).toContain('Saturday, March 20, 2027');
    expect(textOf(hero)).toContain(
      'Recordings and photos will be posted here soon.'
    );
    expect(textOf(hero)).not.toContain('Talks and photos');
    expect(textOf(hero)).not.toContain('are here');
    expect(linksOf(hero)).toEqual([
      'Browse past conferences -> /conference/#past',
      `${newTab('Get news about next year')} -> ${INSTAGRAM}`,
    ]);
  });
});

describe('DateComingHero', () => {
  it('says the date is not announced and where to follow news', () => {
    const hero = <DateComingHero year={2028} newsUrl={INSTAGRAM} />;
    expect(html(hero)).toContain('OUSAC 2028 is coming</h1>');
    expect(textOf(hero)).toContain('The date has not been announced yet.');
    expect(linksOf(hero)).toEqual([
      `${newTab('Follow for news')} -> ${INSTAGRAM}`,
    ]);
  });
});

describe('PhaseSwitch', () => {
  const views = {
    tba: <h1>date coming</h1>,
    upcoming: <h1>upcoming</h1>,
    live: <h1>live</h1>,
    past: <h1>past</h1>,
  };

  it('writes only the state from build time into the page', () => {
    // The date is long past, but the built page must match what the server
    // decided; the browser corrects it after loading (see tests/e2e/home.spec.ts).
    const built = html(
      <PhaseSwitch date="2000-01-01" initialPhase="upcoming" views={views} />
    );
    expect(built).toContain('<h1>upcoming</h1>');
    expect(built.match(/<h1>/g)).toHaveLength(1);

    expect(html(<PhaseSwitch initialPhase="tba" views={views} />)).toContain(
      '<h1>date coming</h1>'
    );
  });
});

describe('numberInWords', () => {
  it('spells out numbers up to ten', () => {
    expect(numberInWords(1)).toBe('one');
    expect(numberInWords(5)).toBe('five');
    expect(numberInWords(10)).toBe('ten');
  });

  it('keeps larger numbers as digits', () => {
    expect(numberInWords(11)).toBe('11');
    expect(numberInWords(24)).toBe('24');
  });
});

describe('withFullStop', () => {
  it('ends a sentence with one full stop, also after a name that has its own', () => {
    expect(withFullStop('Thank you, SMT')).toBe('Thank you, SMT.');
    expect(withFullStop('Thank you, Example Inc.')).toBe(
      'Thank you, Example Inc.'
    );
  });
});

describe('listInWords', () => {
  it('reads naturally for one, two, three or more', () => {
    expect(listInWords([2025])).toBe('2025');
    expect(listInWords([2025, 2026])).toBe('2025 and 2026');
    expect(listInWords([2025, 2026, 2027])).toBe('2025, 2026 and 2027');
    expect(listInWords([2025, 2026, 2027, 2028])).toBe(
      '2025, 2026, 2027 and 2028'
    );
  });
});

const conferenceIn = (
  year: number,
  date: string | undefined,
  archive?: Archive
): Conference => ({ event: { ...event, year, date }, archive });

const photo = { src: '/img/a.webp', alt: 'A full lecture hall.' };

describe('highlightsOf', () => {
  it('finds nothing in a missing or empty archive', () => {
    const nothing = { hasRecordings: false, hasPhotos: false };
    expect(highlightsOf(undefined)).toEqual(nothing);
    // A program or brochure alone is neither a recording nor a photo.
    expect(
      highlightsOf({ photos: [], programUrl: 'https://example.com/p' })
    ).toEqual(nothing);
  });

  it('counts a playlist as recordings', () => {
    expect(highlightsOf({ photos: [], youtubePlaylistId: 'PL1' })).toEqual({
      hasRecordings: true,
      hasPhotos: false,
    });
  });

  it('counts photos on the site or a link to the photo folder as photos', () => {
    expect(highlightsOf({ photos: [photo] }).hasPhotos).toBe(true);
    expect(
      highlightsOf({ photos: [], photosUrl: 'https://example.com/f' }).hasPhotos
    ).toBe(true);
  });
});

describe('recordedTalksYear', () => {
  const recorded = { photos: [], youtubePlaylistId: 'PL1' };

  it('picks the newest earlier year with a playlist', () => {
    const all = [
      conferenceIn(2027, '2027-03-20', recorded),
      conferenceIn(2026, '2026-03-14', { photos: [photo] }),
      conferenceIn(2025, '2025-03-01', recorded),
    ];
    expect(recordedTalksYear(all, 2027)).toBe(2025);
    expect(recordedTalksYear(all, 2028)).toBe(2027);
  });

  it('gives nothing when no earlier year has one', () => {
    expect(
      recordedTalksYear([conferenceIn(2027, '2027-03-20', recorded)], 2027)
    ).toBeUndefined();
  });
});
