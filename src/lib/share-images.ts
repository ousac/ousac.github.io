// The pictures shown when a page is shared (in a chat, on LinkedIn and so
// on): public/img/og/general.png, and one per conference year such as
// public/img/og/2027.png. `npm run og` (scripts/og.mjs) draws them from the
// words worked out here, and notes those words in share-images.json so the
// build can tell when a picture is out of date (see checkShareImages). No file access here.
import type { Conference, ConferenceEvent, Settings } from './content/schema';
import { formatShortDate } from './dates';
import { numberInWords } from './words';

export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };

/** The words on one picture. */
type ShareImageText = {
  /** The large white line. */
  heading: string;
  /** The gold line. */
  lead?: string;
  /** The smaller white line. */
  note?: string;
};

/** What `npm run og` notes down: the words each picture was made with. */
export type ShareImageRecord = Record<string, ShareImageText | undefined>;

/** Where a picture is on the site: the year's, or the general one. */
export const shareImagePath = (year?: number): string =>
  `/img/og/${year ?? 'general'}.png`;

const capitalised = (words: string) =>
  `${words.charAt(0).toUpperCase()}${words.slice(1)}`;

/**
 * The words on a year's picture, or on the general one when no `event` is
 * given. A date or city that is not known is left out. Nothing here may
 * stop being true after the conference day ("Register now"), because the
 * picture is not made again when the day passes.
 */
export function shareImageText(
  settings: Settings,
  clubCount: number,
  event?: ConferenceEvent
): ShareImageText {
  if (!event) {
    return {
      heading: settings.name,
      lead: `${capitalised(numberInWords(clubCount))} university sports analytics clubs`,
    };
  }

  const lead = [event.date && formatShortDate(event.date), event.city]
    .filter(Boolean)
    .join(' · ');
  return {
    heading: `${settings.shortName} ${event.year}`,
    ...(lead && { lead }),
    note: 'Sports analytics conference',
  };
}

/** The picture described in words, for people who cannot see it. */
const shareImageAlt = ({ heading, lead, note }: ShareImageText) =>
  [heading, note, lead].filter(Boolean).join('. ');

/** What `checkShareImages` found. Only `errors` stop the build. */
type ShareImageCheck = {
  /** The general picture is missing, so some page would have none. */
  errors: string[];
  /** Pictures to make again when someone can. The site is still published. */
  warnings: string[];
  /** Years whose pages show the general picture until theirs is made. */
  yearsUsingGeneral: number[];
};

/**
 * Compares the pictures with the content, with messages for the person
 * editing the site.
 *
 * A year's picture that is missing, or was made before its date or city
 * changed, never stops the site being published: someone who edits a date
 * on github.com cannot run `npm run og`. That year's pages show the general
 * picture, which states no date, and a warning names the file and the
 * command. Only a missing general picture is an error.
 */
export function checkShareImages(
  settings: Settings,
  clubCount: number,
  conferences: Conference[],
  record: ShareImageRecord,
  imageExists: (publicPath: string) => boolean
): ShareImageCheck {
  const check: ShareImageCheck = {
    errors: [],
    warnings: [],
    yearsUsingGeneral: [],
  };
  const general = `public${shareImagePath()}`;
  const fix =
    'To fix it, run "npm run og" on a computer and commit the files it changes.';
  const upToDate = (key: string, event?: ConferenceEvent) =>
    JSON.stringify(record[key]) ===
    JSON.stringify(shareImageText(settings, clubCount, event));
  const shouldSay = (event?: ConferenceEvent) =>
    shareImageAlt(shareImageText(settings, clubCount, event));

  if (!imageExists(shareImagePath())) {
    check.errors.push(
      `${general} is missing. It is the picture shown when a link to the site is shared, and every page needs it. Run "npm run og" to make it, then build again.`
    );
  } else if (!upToDate('general')) {
    check.warnings.push(
      `${general} is out of date: it should now say "${shouldSay()}". It is still used. ${fix}`
    );
  }

  for (const { event } of conferences) {
    const { year } = event;
    const file = `public${shareImagePath(year)}`;
    const meanwhile = `Until it is made again, links to OUSAC ${year} are shared with the general picture (${general}), and the site is published as usual. ${fix}`;

    if (!imageExists(shareImagePath(year))) {
      check.warnings.push(`${file} is missing. ${meanwhile}`);
    } else if (!upToDate(String(year), event)) {
      check.warnings.push(
        `${file} is out of date: it should now say "${shouldSay(event)}". ${meanwhile}`
      );
    } else continue;
    check.yearsUsingGeneral.push(year);
  }
  return check;
}

/**
 * The picture for a page: the one of `event`'s year, or the general one for
 * a page that belongs to no year or whose year is in `yearsUsingGeneral`.
 */
export function shareImageFor(
  settings: Settings,
  clubCount: number,
  event?: ConferenceEvent,
  yearsUsingGeneral: number[] = []
) {
  const shown =
    event && !yearsUsingGeneral.includes(event.year) ? event : undefined;
  return {
    url: shareImagePath(shown?.year),
    ...SHARE_IMAGE_SIZE,
    alt: shareImageAlt(shareImageText(settings, clubCount, shown)),
  };
}
