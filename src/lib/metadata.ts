// What search engines and link previews are told about each page: its title,
// description, real address and share image. Server code only.
import type { Metadata } from 'next';

import shareImageRecord from './share-images.json';
import {
  ContentError,
  clubs,
  conferences,
  fail,
  imageExistsInPublic,
  settings,
} from './content';
import type { ConferenceEvent } from './content/schema';
import { formatShortDate } from './dates';
import { checkShareImages, shareImageFor } from './share-images';

/** The live site, with no slash at the end. */
export const SITE_URL = settings.siteUrl.replace(/\/$/, '');

/** The title of the homepage, and of any page that has none of its own. */
export const SITE_TITLE = `${settings.shortName} | ${settings.name}`;

// Search results cut a description off at about 160 characters, and one
// under 50 says too little to be shown.
const SHORTEST = 50;
const LONGEST = 160;

/**
 * The share images compared with the content. Only a missing general image
 * stops the build. A year's image that is missing or out of date is left
 * out, and that year's pages show the general one: `npm run check-content`,
 * which runs before every build, prints the warnings once.
 */
export const shareImages = checkShareImages(
  settings,
  clubs.length,
  conferences,
  shareImageRecord,
  imageExistsInPublic
);
if (shareImages.errors.length > 0) fail(shareImages.errors);

/** The share image for a page: its conference year's, or the general one. */
export const shareImage = (year?: number) =>
  shareImageFor(
    settings,
    clubs.length,
    conferences.find((conference) => conference.event.year === year)?.event,
    shareImages.yearsUsingGeneral
  );

// The space after a sentence. A full stop after one of these short forms does
// not end one: "40 St. George St", "Dr. Okafor", "the U. of Toronto".
const SENTENCE_END =
  /(?<=[.!?])(?<!\b(?:St|Dr|Prof|Mr|Ms|Mrs|Sr|Jr|vs|U|e\.g|i\.e)\.)\s+/;

/** The whole sentences from the start of `text` that fit in `room` characters. */
function wholeSentences(text: string, room: number): string {
  let fitted = '';
  for (const sentence of text.trim().split(SENTENCE_END)) {
    const longer = fitted ? `${fitted} ${sentence}` : sentence;
    if (longer.length > room) break;
    fitted = longer;
  }
  return fitted;
}

/** `text` cut between words to fit in `room` characters, ending in "…". */
function cutAtWord(text: string, room: number): string {
  const cut = text.slice(0, room); // room - 1 characters and the "…"
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:]$/, '')}…`;
}

/**
 * Makes text from content/ fit a description: the whole sentences that fit
 * in 160 characters, so a long text loses its last sentences and never stops
 * mid-sentence. The text is cut only when those sentences are too little to
 * show: a first sentence that is too long by itself, or that follows a very
 * short one.
 */
export function fitDescription(text: string, room = LONGEST): string {
  const whole = wholeSentences(text, room);
  const isEnough = whole.length >= SHORTEST || text.trim().length <= room;
  return isEnough ? whole : cutAtWord(text.trim(), room);
}

/**
 * The description of a conference year: the year, date and city, then its
 * summary from event.ts. It is true before and after the day. When the
 * summary is too long to follow the date and city, they are left out (the
 * page title has the year) before any of the summary is.
 */
export function conferenceDescription(event: ConferenceEvent): string {
  const { year, date, city, summary } = event;
  const name = `${settings.shortName} ${year} conference`;
  const facts = [name, date && formatShortDate(date), city]
    .filter(Boolean)
    .join(', ');

  const description =
    [`${facts}.`, `${name}.`]
      .map((lead) => {
        const fitted = wholeSentences(summary, LONGEST - lead.length - 1);
        return fitted ? `${lead} ${fitted}` : '';
      })
      .find((fitted) => fitted.length >= SHORTEST) ??
    `${name}. ${cutAtWord(summary.trim(), LONGEST - name.length - 2)}`;

  if (description.length < SHORTEST) {
    throw new ContentError(
      `content/${year}/event.ts: summary "${summary}" is too short to describe the conference in search results. Write it as a full sentence.`
    );
  }
  return description;
}

interface PageMetadataOptions {
  /** Without the site name: "About" becomes "About | OUSAC". */
  title: string;
  /** 50 to 160 characters, and true whatever today's date is. */
  description: string;
  /** The page's address on this site, ending in a slash: '/about/'. */
  path: string;
  /** For a conference page: its year, to show that year's share image. */
  year?: number;
  /** Use `title` as it is, with no " | OUSAC" added. */
  absoluteTitle?: boolean;
}

/** What a link preview shows. `path` is the page the link leads to. */
export function linkPreview({
  title,
  description,
  path,
  year,
}: Pick<PageMetadataOptions, 'title' | 'description' | 'path' | 'year'>): Pick<
  Metadata,
  'openGraph' | 'twitter'
> {
  const image = shareImage(year);

  return {
    openGraph: {
      type: 'website',
      locale: 'en_CA',
      siteName: settings.shortName,
      url: path,
      title,
      description,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image.url],
    },
  };
}

/**
 * Everything one page tells search engines and link previews. Every real
 * page uses this, so each has its own title, description, address and share
 * image. (A page's `openGraph` replaces the layout's, so all of it is here.)
 *
 * Pages change with the date without being rebuilt, so a title or
 * description must not say "upcoming", "next" or "opens soon".
 */
export function pageMetadata({
  title,
  description,
  path,
  year,
  absoluteTitle = false,
}: PageMetadataOptions): Metadata {
  if (description.length < SHORTEST || description.length > LONGEST) {
    throw new Error(
      `The description of ${path} is ${description.length} characters: "${description}". Search results need ${SHORTEST} to ${LONGEST}. Change it where that page calls pageMetadata.`
    );
  }

  const fullTitle = absoluteTitle ? title : `${title} | ${settings.shortName}`;

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    ...linkPreview({ title: fullTitle, description, path, year }),
  };
}
