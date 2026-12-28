import { describe, expect, it } from 'vitest';

import {
  abstractTermsFor,
  alternateTones,
  coverPhoto,
  dayOverview,
  finishedConferences,
  newestWith,
} from '@/lib/conference';
import type { ScheduleItem } from '@/lib/content/schema';

import { year } from './fixtures';

const item = (
  id: string,
  start: string,
  type: ScheduleItem['type'],
  title = id
): ScheduleItem => ({ id, start, type, title, speakerIds: [] });

describe('dayOverview', () => {
  it('drops breaks and turns a run of talks into one row', () => {
    const rows = dayOverview([
      item('a', '09:00', 'social', 'Registration'),
      item('b', '10:00', 'keynote', 'Keynote 1'),
      item('c', '10:30', 'talk', 'Challenge winner'),
      item('d', '10:45', 'break', 'Stretch Break'),
      item('e', '11:00', 'talk', 'Talk 1'),
      item('f', '11:15', 'talk', 'Talk 2'),
      item('g', '11:30', 'talk', 'Talk 3'),
      item('h', '12:00', 'social', 'Lunch'),
    ]);

    expect(rows.map((row) => [row.start, row.title])).toEqual([
      ['09:00', 'Registration'],
      ['10:00', 'Keynote 1'],
      ['10:30', 'Challenge winner'],
      ['11:00', '3 talks'],
      ['12:00', 'Lunch'],
    ]);
  });

  it('keeps a short day as it is', () => {
    const day = [item('a', '09:00', 'keynote'), item('b', '10:00', 'talk')];
    expect(dayOverview(day)).toEqual(day);
  });
});

describe('newestWith', () => {
  const schedule = [item('a', '09:00', 'keynote')];
  const conferences = [year(2027), year(2026, { schedule }), year(2025)];

  it('finds the year itself, or the newest finished year that has the part', () => {
    expect(newestWith(conferences, 2027, 'schedule', 2027)?.event.year).toBe(
      2026
    );
    expect(newestWith(conferences, 2026, 'schedule', 2027)?.event.year).toBe(
      2026
    );
  });

  it('never borrows from a year that is not over yet', () => {
    const next = [
      year(2028),
      year(2027, { schedule }),
      year(2026, { schedule }),
    ];
    expect(newestWith(next, 2028, 'schedule', 2027)?.event.year).toBe(2026);
    expect(newestWith(next, 2028, 'schedule', 2028)?.event.year).toBe(2027);
  });

  it('finds nothing when no year that early has it', () => {
    expect(newestWith(conferences, 2025, 'schedule', 2027)).toBeUndefined();
    expect(newestWith(conferences, 2027, 'speakers', 2027)).toBeUndefined();
  });
});

describe('abstractTermsFor', () => {
  const years = [
    year(2028),
    year(2027, {}, { abstractTerms: 'New terms.' }),
    year(2026, {}, { abstractTerms: 'Old terms.' }),
    year(2025),
  ];

  it('gives a year its own terms', () => {
    expect(abstractTermsFor(years, 2027, 2027)).toEqual({
      year: 2027,
      terms: 'New terms.',
    });
  });

  it('borrows from the newest finished year, and names that year', () => {
    expect(abstractTermsFor(years, 2028, 2028)?.year).toBe(2027);
    // 2027 is not over yet, so its terms may still change.
    expect(abstractTermsFor(years, 2028, 2027)).toEqual({
      year: 2026,
      terms: 'Old terms.',
    });
  });

  it('gives nothing when no year that early has any', () => {
    expect(abstractTermsFor(years, 2025, 2027)).toBeUndefined();
  });
});

describe('alternateTones', () => {
  it('takes turns between white and pale, whichever parts are left out', () => {
    expect(
      alternateTones({
        watch: true,
        photos: true,
        speakers: false,
        venue: true,
      })
    ).toEqual({ watch: 'white', photos: 'pale', venue: 'white' });
    expect(
      alternateTones({ watch: false, photos: true, speakers: true })
    ).toEqual({ photos: 'white', speakers: 'pale' });
  });
});

describe('finishedConferences', () => {
  // Newest first, as the content module gives them.
  const all = [2028, 2027, 2026, 2025].map((value) => year(value));
  const yearsOf = (currentYear: number, currentIsOver: boolean) =>
    finishedConferences(all, currentYear, currentIsOver).map(
      ({ event }) => event.year
    );

  it('is every year before the current one, newest first', () => {
    expect(yearsOf(2027, false)).toEqual([2026, 2025]);
    expect(yearsOf(2025, false)).toEqual([]);
  });

  it('adds the current year once its day is over, and never a later year', () => {
    expect(yearsOf(2027, true)).toEqual([2027, 2026, 2025]);
    expect(yearsOf(2028, true)).toEqual([2028, 2027, 2026, 2025]);
  });
});

describe('coverPhoto', () => {
  const tall = { src: '/tall.webp', width: 1600, height: 2400 };
  const wide = { src: '/wide.webp', width: 1600, height: 1067 };

  it('prefers the first wide photo, which keeps faces when cropped', () => {
    expect(coverPhoto([tall, wide, { ...wide, src: '/other.webp' }])).toBe(
      wide
    );
  });

  it('falls back to the first photo, or to nothing', () => {
    expect(coverPhoto([tall, { ...tall, src: '/tall2.webp' }])).toBe(tall);
    expect(coverPhoto([])).toBeUndefined();
  });
});
