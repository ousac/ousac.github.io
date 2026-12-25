import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  conferences,
  currentConference,
  findUnusedContent,
  getConference,
  imageExistsInPublic,
  latestSponsors,
  settings,
  validateConference,
  validateSite,
} from '@/lib/content';
import { clubsSchema, settingsSchema } from '@/lib/content/schema';
import type { Conference, Settings } from '@/lib/content/schema';

const everyImageExists = () => true;

const validEvent = () => ({
  year: 2027,
  date: '2027-03-20',
  city: 'Toronto',
  summary: 'Students present sports analytics research.',
  registration: { status: 'not-open' },
  abstracts: { status: 'not-open' },
});

const validConference = () => ({
  event: validEvent(),
  speakers: [
    {
      id: 's1',
      firstName: 'Sam',
      lastName: 'Example',
      role: 'Analyst',
      organization: 'Example FC',
      image: '/img/speakers/sam.png',
      category: 'keynote',
    },
  ],
  schedule: [
    {
      id: 'k1',
      start: '10:00',
      end: '10:30',
      title: 'Keynote 1',
      type: 'keynote',
      speakerIds: ['s1'],
    },
  ],
  sponsors: [
    {
      id: 'sp1',
      name: 'Example Co',
      tier: 'Gold',
      logo: '/img/sponsors/example.png',
      url: 'https://example.com/',
    },
  ],
  archive: {
    photos: [
      { src: '/img/archive/a.jpg', alt: 'A presenter speaks at the lectern.' },
    ],
  },
});

/** Runs the checks and returns the error message, or fails if nothing threw. */
function problemsWith(
  input: unknown,
  imageExists: (publicPath: string) => boolean = everyImageExists
): string {
  try {
    validateConference(input, imageExists);
  } catch (error) {
    return (error as Error).message;
  }
  throw new Error('Expected the content checks to fail, but they passed.');
}

describe('validateConference', () => {
  it('accepts a full year and returns it', () => {
    const conference = validateConference(validConference(), everyImageExists);

    expect(conference.event.year).toBe(2027);
    expect(conference.speakers).toHaveLength(1);
    expect(conference.schedule?.[0].speakerIds).toEqual(['s1']);
  });

  it('accepts a year that only has an event', () => {
    const conference = validateConference(
      { event: validEvent() },
      everyImageExists
    );

    expect(conference.speakers).toBeUndefined();
    expect(conference.archive).toBeUndefined();
  });

  it('accepts an event with no date yet', () => {
    const event = { ...validEvent(), date: undefined };

    expect(() => validateConference({ event }, everyImageExists)).not.toThrow();
  });

  it('accepts an event with no city yet', () => {
    const event = { ...validEvent(), city: undefined };

    expect(() => validateConference({ event }, everyImageExists)).not.toThrow();
  });

  it('accepts a cost, who can attend and an online option', () => {
    const event = {
      ...validEvent(),
      cost: 'Free.',
      whoCanAttend: 'Open to students.',
      online: 'Watch from home.',
    };

    expect(validateConference({ event }, everyImageExists).event).toMatchObject(
      {
        cost: 'Free.',
        whoCanAttend: 'Open to students.',
        online: 'Watch from home.',
      }
    );
  });

  it.each([
    ['cost', '', 'This is empty.'],
    ['cost', 20, 'Write this as text, in quotes.'],
    ['whoCanAttend', ' ', 'This is empty.'],
    ['whoCanAttend', '...', 'still says "..."'],
    ['online', '', 'This is empty.'],
    ['online', true, 'Write this as text, in quotes.'],
  ])(
    'says in plain words what is wrong with %s: %j',
    (field, value, advice) => {
      const message = problemsWith({
        event: { ...validEvent(), [field]: value },
      });

      expect(message).toContain(`content/2027/event.ts: ${field}`);
      expect(message).toContain(advice);
    }
  );

  it('names a misspelled field', () => {
    const event = { ...validEvent(), sumary: 'Oops.' };

    expect(problemsWith({ event })).toContain(
      'content/2027/event.ts: "sumary" is not a field that can be used here. Check the spelling.'
    );
  });

  it('accepts a folder named after its year', () => {
    expect(() =>
      validateConference({ event: validEvent() }, everyImageExists, '2027')
    ).not.toThrow();
  });

  it('rejects a folder whose name and year differ, naming both', () => {
    const check = () =>
      validateConference({ event: validEvent() }, everyImageExists, '2028');

    expect(check).toThrow(
      'content/2028/event.ts: year is 2027, but the folder is named 2028. Change one so they match.'
    );
  });

  it('names a missing required field', () => {
    const event = { ...validEvent(), summary: undefined };
    const message = problemsWith({ event });

    expect(message).toContain('content/2027/event.ts');
    expect(message).toContain('summary');
    expect(message).toContain('missing');
  });

  it('rejects a date that is not on the calendar', () => {
    const event = { ...validEvent(), date: '2027-02-30' };
    const message = problemsWith({ event });

    expect(message).toContain('content/2027/event.ts');
    expect(message).toContain('"2027-02-30"');
  });

  it('rejects a date in a different year from the event', () => {
    const event = { ...validEvent(), date: '2028-03-20' };

    expect(problemsWith({ event })).toContain(
      'content/2027/event.ts: date "2028-03-20": The date is in a different year from `year`. Change one so they match.'
    );
  });

  it('rejects "..." left where the text should be', () => {
    const message = problemsWith({
      event: {
        ...validEvent(),
        dataChallenge: { title: '...', text: ' ... ' },
      },
    });

    expect(message).toContain('content/2027/event.ts: dataChallenge > title');
    expect(message).toContain('content/2027/event.ts: dataChallenge > text');
    expect(message).toContain('still says "..."');
  });

  it('accepts "..." inside a real text', () => {
    const event = { ...validEvent(), city: 'Toronto... again' };

    expect(() => validateConference({ event }, everyImageExists)).not.toThrow();
  });

  it.each([
    ['firstName', 'First'],
    ['lastName', 'Last'],
  ] as const)(
    'rejects the %s of the example speaker, "%s"',
    (field, untouched) => {
      const conference = validConference();
      conference.speakers[0][field] = untouched;

      expect(problemsWith(conference)).toContain(
        `content/2027/speakers.ts: entry 1 (id "s1") > ${field} "${untouched}": This is the example name.`
      );
    }
  );

  it.each([
    'https://www.youtube.com/playlist?list=PL1a-B_2',
    'list=PL1a-B_2',
    'PL1a-B_2&index=3',
  ])('rejects %s as a playlist id', (youtubePlaylistId) => {
    const { event, archive } = validConference();

    expect(
      problemsWith({ event, archive: { ...archive, youtubePlaylistId } })
    ).toContain(
      `content/2027/archive.ts: youtubePlaylistId "${youtubePlaylistId}": Write only the part after "list=" in the playlist link.`
    );
  });

  it('accepts the part after "list=" as a playlist id', () => {
    const { event, archive } = validConference();
    const input = {
      event,
      archive: { ...archive, youtubePlaylistId: 'PL1a-B_2' },
    };

    expect(() => validateConference(input, everyImageExists)).not.toThrow();
  });

  it('rejects an open registration with no link', () => {
    const event = { ...validEvent(), registration: { status: 'open' } };
    const message = problemsWith({ event });

    expect(message).toContain('content/2027/event.ts');
    expect(message).toContain('registration');
    expect(message).toContain('"open"');
    expect(message).toContain('url');
  });

  it('accepts an open registration that has a link', () => {
    const event = {
      ...validEvent(),
      registration: {
        status: 'open',
        url: 'https://example.com/register',
        deadline: '2027-03-10',
      },
    };

    expect(() => validateConference({ event }, everyImageExists)).not.toThrow();
  });

  it('rejects a schedule item that names an unknown speaker', () => {
    const conference = validConference();
    conference.schedule[0].speakerIds = ['ghost'];

    expect(problemsWith(conference)).toContain(
      'content/2027/schedule.ts: "Keynote 1" lists speaker "ghost", but speakers.ts has no speaker with that id.'
    );
  });

  it('rejects a schedule that names speakers when the year has none', () => {
    const { event, schedule } = validConference();
    const message = problemsWith({ event, schedule });

    expect(message).toContain('content/2027/schedule.ts');
    expect(message).toContain('"s1"');
  });

  it('rejects two speakers with the same id', () => {
    const conference = validConference();
    conference.speakers.push({ ...conference.speakers[0], firstName: 'Alex' });
    const message = problemsWith(conference);

    expect(message).toContain('content/2027/speakers.ts');
    expect(message).toContain('"s1"');
    expect(message).toContain('more than one');
  });

  it('rejects an image that is not in public/', () => {
    const message = problemsWith(
      validConference(),
      (publicPath) => publicPath !== '/img/speakers/sam.png'
    );

    expect(message).toContain('content/2027/speakers.ts');
    expect(message).toContain('"/img/speakers/sam.png"');
    expect(message).toContain('public/img/speakers/sam.png');
  });

  it('checks sponsor logos and archive photos too', () => {
    const message = problemsWith(validConference(), () => false);

    expect(message).toContain('content/2027/sponsors.ts');
    expect(message).toContain('"/img/sponsors/example.png"');
    expect(message).toContain('content/2027/archive.ts');
    expect(message).toContain('"/img/archive/a.jpg"');
  });

  it('rejects two photos described with the same words', () => {
    const input = validConference();
    input.archive.photos.push({
      src: '/img/archive/b.jpg',
      alt: input.archive.photos[0].alt,
    });

    expect(problemsWith(input)).toContain(
      'content/2027/archive.ts: alt "A presenter speaks at the lectern." is used for more than one photo.'
    );
  });

  it('puts the schedule in time order, keeping the order written for a tie', () => {
    const input = validConference();
    const [first] = input.schedule;
    input.schedule = [
      { ...first, id: 'late', start: '13:00', end: '14:00' },
      { ...first, id: 'tie-1', start: '10:00' },
      { ...first, id: 'tie-2', start: '10:00' },
      { ...first, id: 'early', start: '09:00' },
    ];

    const { schedule } = validateConference(input, everyImageExists);
    expect(schedule?.map(({ id }) => id)).toEqual([
      'early',
      'tie-1',
      'tie-2',
      'late',
    ]);
  });

  it('rejects a time that is not on a 24-hour clock', () => {
    const conference = validConference();
    conference.schedule[0].start = '9:00 AM';
    const message = problemsWith(conference);

    expect(message).toContain('content/2027/schedule.ts');
    expect(message).toContain('"9:00 AM"');
  });

  it.each([
    {
      mistake: 'before the morning',
      start: '01:30',
      end: '02:00',
      at: 'start',
    },
    {
      mistake: 'ending before it starts',
      start: '13:00',
      end: '01:30',
      at: 'end',
    },
    { mistake: 'ending as it starts', start: '13:00', end: '13:00', at: 'end' },
  ])('rejects a session $mistake', ({ start, end, at }) => {
    const conference = validConference();
    Object.assign(conference.schedule[0], { start, end });
    const message = problemsWith(conference);

    expect(message).toContain(
      `content/2027/schedule.ts: entry 1 (id "k1") > ${at}`
    );
    expect(message).toContain('Use the 24-hour clock: 1:30 pm is 13:30.');
  });

  it('accepts a session from 06:00 and one with no end', () => {
    const conference = validConference();
    const [first] = conference.schedule;
    const input = {
      ...conference,
      schedule: [
        { ...first, start: '06:00', end: '06:30' },
        { ...first, id: 'k2', start: '13:30', end: undefined },
      ],
    };

    expect(() => validateConference(input, everyImageExists)).not.toThrow();
  });

  it('lists every broken rule at once', () => {
    const event = { ...validEvent(), date: '2027-02-30', summary: undefined };
    const message = problemsWith({ event });

    expect(message).toContain('content/2027/event.ts: date "2027-02-30"');
    expect(message).toContain('content/2027/event.ts: summary is missing.');
  });

  it('lists every broken link between files at once', () => {
    const conference = validConference();
    conference.schedule[0].speakerIds = ['ghost'];
    const message = problemsWith(conference, () => false);

    expect(message).toContain('"ghost"');
    expect(message).toContain('"/img/speakers/sam.png"');
  });

  it('names the entry a problem is in', () => {
    const conference = validConference();
    conference.speakers[0].category = 'keynot';

    expect(problemsWith(conference)).toContain(
      'content/2027/speakers.ts: entry 1 (id "s1") > category "keynot": Use one of "keynote", "panel", "student".'
    );
  });

  it('rejects a list with nothing in it', () => {
    const message = problemsWith({ event: validEvent(), speakers: [] });

    expect(message).toContain('content/2027/speakers.ts');
    expect(message).toContain('empty');
  });
});

describe('findUnusedContent', () => {
  let content: string;

  beforeAll(async () => {
    content = await mkdtemp(path.join(os.tmpdir(), 'ousac-content-'));
    for (const file of [
      '_template/event.ts',
      '2027/event.ts',
      '2027/speakers.ts',
      '2027/archive.ts',
      '2028/event.ts',
      '2028/speakers.ts',
    ]) {
      await mkdir(path.dirname(path.join(content, file)), { recursive: true });
      await writeFile(path.join(content, file), '');
    }
  });

  afterAll(async () => {
    await rm(content, { recursive: true, force: true });
  });

  it('names a year that is not listed and a file that is not switched on', () => {
    const warnings = findUnusedContent(content, {
      '2027': { event: {}, archive: {} },
    });

    expect(warnings).toHaveLength(2);
    expect(warnings[0]).toMatch(
      /^content\/2027\/speakers\.ts .*not switched on.*content\/2027\/index\.ts/
    );
    expect(warnings[1]).toMatch(
      /^content\/2028 .*src\/lib\/content\/index\.ts/
    );
  });

  it('has nothing to say when everything is used', () => {
    expect(
      findUnusedContent(content, {
        '2027': { event: {}, archive: {}, speakers: [] },
        '2028': { event: {}, speakers: [] },
      })
    ).toEqual([]);
  });
});

describe('imageExistsInPublic', () => {
  it('finds a file in public/', () => {
    expect(imageExistsInPublic('/img/ousac-logo.webp')).toBe(true);
  });

  it('needs the same capital letters as the file, as the live server does', () => {
    expect(imageExistsInPublic('/img/OUSAC-logo.webp')).toBe(false);
    expect(imageExistsInPublic('/IMG/ousac-logo.webp')).toBe(false);
  });

  it('rejects a folder and a file that is not there', () => {
    expect(imageExistsInPublic('/img/speakers')).toBe(false);
    expect(imageExistsInPublic('/img/nobody.png')).toBe(false);
  });

  it('does not look outside public/', () => {
    expect(imageExistsInPublic('/../package.json')).toBe(false);
  });
});

describe('clubsSchema', () => {
  it('asks for a club when the list is empty', () => {
    const message = clubsSchema.safeParse([]).error?.issues[0].message;

    expect(message).toContain('Add at least one club');
    expect(message).not.toContain('index.ts');
  });
});

describe('validateSite', () => {
  const settings = { currentYear: 2027 } as Settings;
  const year = (value: number) =>
    ({
      ...validConference(),
      event: { ...validEvent(), year: value },
    }) as Conference;

  it('accepts a current year that has a folder', () => {
    expect(() =>
      validateSite(settings, [year(2027), year(2026)])
    ).not.toThrow();
  });

  it('rejects a current year with no folder', () => {
    const check = () =>
      validateSite({ ...settings, currentYear: 2030 }, [year(2027)]);

    expect(check).toThrow('content/settings.ts');
    expect(check).toThrow('2030');
  });

  it('rejects two folders with the same year', () => {
    const check = () =>
      validateSite(settings, [year(2027), year(2026), year(2026)]);

    expect(check).toThrow('2026');
    expect(check).toThrow('event.ts');
  });

  it.each(['schedule', 'speakers'] as const)(
    'asks for %s in at least one year, as the site has a page for them',
    (part) => {
      const without = { ...year(2027), [part]: undefined };

      expect(() => validateSite(settings, [without])).toThrow(
        `no year has ${part === 'schedule' ? 'a schedule' : 'speakers'}`
      );
      expect(() => validateSite(settings, [without, year(2026)])).not.toThrow();
    }
  );
});

describe('texts used in search results', () => {
  it('asks for a longer summary', () => {
    const input = validConference();
    input.event.summary = 'Talks.';

    expect(problemsWith(input)).toContain(
      'content/2027/event.ts: summary "Talks.": This is too short'
    );
  });

  it('asks for a longer site description', () => {
    const result = settingsSchema.safeParse({
      ...settings,
      description: 'A coalition of clubs.',
    });

    expect(result.error?.issues[0].path).toEqual(['description']);
    expect(result.error?.issues[0].message).toMatch(/too short.*50/);
  });
});

// These load the real files in content/, so a mistake there fails here as
// well as in the build. Content changes all the time and is published as soon
// as the checks pass, so only what is true of ANY valid content belongs here:
// never a date, a name or a number of entries.
describe('the site content', () => {
  const years = conferences.map((conference) => conference.event.year);

  it('has every year once, newest first', () => {
    expect(years.length).toBeGreaterThan(0);
    expect(years).toEqual([...new Set(years)].sort((a, b) => b - a));
  });

  it('has the current year', () => {
    expect(currentConference.event.year).toBe(settings.currentYear);
    expect(getConference(settings.currentYear)).toBe(currentConference);
  });

  it('takes sponsors from the newest year that has them, up to the current one', () => {
    const newest = conferences.find(
      ({ event, sponsors }) => sponsors && event.year <= settings.currentYear
    );

    expect(latestSponsors.sponsors).toEqual(newest?.sponsors ?? []);
    expect(latestSponsors.year).toBe(
      newest?.event.year ?? settings.currentYear
    );
  });

  it('returns nothing for a year with no folder', () => {
    expect(getConference(Math.min(...years) - 1)).toBeUndefined();
  });
});
