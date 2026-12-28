// What the conference pages work out from the content. No file access here,
// so the browser tests use these too and always agree with the pages.
import type { Conference, ScheduleItem, Speaker } from './content/schema';

/**
 * A day at a glance: breaks are left out, and talks that follow one another
 * become one row such as "3 talks". The schedule page has every entry.
 */
export function dayOverview(items: ScheduleItem[]): ScheduleItem[] {
  const rows: { first: ScheduleItem; talks: number }[] = [];
  let lastWasTalk = false;

  for (const item of items) {
    const isTalk = item.type === 'talk';
    if (isTalk && lastWasTalk) {
      rows[rows.length - 1].talks += 1;
    } else if (item.type !== 'break') {
      rows.push({ first: item, talks: 1 });
    }
    lastWasTalk = isTalk;
  }

  return rows.map(({ first, talks }) =>
    talks > 1 ? { ...first, title: `${talks} talks` } : first
  );
}

/**
 * The conferences that are over, newest first: every year before the current
 * one, and the current year too once its day has passed. This one rule
 * decides what counts as past on every page.
 */
export function finishedConferences(
  conferences: Conference[],
  currentYear: number,
  currentIsOver: boolean
): Conference[] {
  return conferences.filter(
    ({ event }) =>
      event.year < currentYear || (currentIsOver && event.year === currentYear)
  );
}

/**
 * True for the year itself and for finished years before it. Years before
 * the current one are over; the current year and later ones may not have
 * happened yet, so nothing is borrowed from them.
 */
const canShow = (source: number, year: number, currentYear: number) =>
  source === year || source < Math.min(year, currentYear);

/**
 * Whose speakers, schedule or sponsors a year's page shows: its own, or
 * until it has them, those of the newest finished year that does.
 * `conferences` is newest first.
 */
export function newestWith(
  conferences: Conference[],
  year: number,
  part: 'speakers' | 'schedule' | 'sponsors',
  currentYear: number
): Conference | undefined {
  return conferences.find(
    (conference) =>
      conference[part] && canShow(conference.event.year, year, currentYear)
  );
}

/**
 * How presenting works, for a year's page: its own `abstractTerms`, or those
 * of the newest finished year that wrote them. `year` is the year they are
 * from, so the page can say so. `conferences` is newest first.
 */
export function abstractTermsFor(
  conferences: Conference[],
  year: number,
  currentYear: number
): { year: number; terms: string } | undefined {
  for (const { event } of conferences) {
    if (event.abstractTerms && canShow(event.year, year, currentYear)) {
      return { year: event.year, terms: event.abstractTerms };
    }
  }
  return undefined;
}

/**
 * The background of each part of a page that is shown, in order: white and
 * pale take turns, so two sections in a row never run together when a part
 * between them is left out.
 */
export function alternateTones<Part extends string>(
  shown: Record<Part, boolean>
): Partial<Record<Part, 'white' | 'pale'>> {
  const parts = (Object.keys(shown) as Part[]).filter((part) => shown[part]);
  return Object.fromEntries(
    parts.map((part, index) => [part, index % 2 ? 'pale' : 'white'])
  ) as Partial<Record<Part, 'white' | 'pale'>>;
}

/** The few speakers a year's page shows: the keynotes, or the first four people. */
export function featuredSpeakers(speakers: Speaker[]): Speaker[] {
  const keynotes = speakers.filter(({ category }) => category === 'keynote');
  return keynotes.length > 0 ? keynotes : speakers.slice(0, 4);
}

/** Where a year's recorded talks play: the page on YouTube, and the player. */
export const playlistUrl = (playlistId: string): string =>
  `https://www.youtube.com/playlist?list=${playlistId}`;
export const playlistEmbedUrl = (playlistId: string): string =>
  `https://www.youtube-nocookie.com/embed/videoseries?list=${playlistId}`;

/**
 * The photo that stands for a year where it is cropped to a wide shape: the
 * first wide one, because cropping a tall photo cuts people's heads off.
 * Falls back to the first photo.
 */
export function coverPhoto<Photo extends { width: number; height: number }>(
  photos: Photo[]
): Photo | undefined {
  return photos.find(({ width, height }) => width > height) ?? photos[0];
}
