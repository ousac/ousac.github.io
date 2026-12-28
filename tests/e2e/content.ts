// Reads every year folder in content/ for the browser tests, so they follow
// the content: nobody has to edit a test after editing a content file.
// (src/lib/content does the same for the site, but only runs inside Next.js.)
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import {
  conferenceSchema,
  settingsSchema,
  type Conference,
} from '../../src/lib/content/schema';
import clubs from '../../content/clubs';
import settings from '../../content/settings';

const contentFolder = path.join(__dirname, '../../content');

// A new folder is not part of the site until it is listed here.
const loader = readFileSync(
  path.join(__dirname, '../../src/lib/content/index.ts'),
  'utf8'
);

/** Every conference year, newest first, as the site reads it. */
export const conferences: Conference[] = readdirSync(contentFolder)
  .filter((name) => /^\d{4}$/.test(name))
  .filter((name) => loader.includes(`'@content/${name}'`))
  .map((name) =>
    conferenceSchema.parse(
      // The folders are only known when the tests run, so they cannot be
      // listed as imports at the top.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      { ...require(path.join(contentFolder, name)) }
    )
  )
  .sort((a, b) => b.event.year - a.event.year);

const current = conferences.find(
  (conference) => conference.event.year === settings.currentYear
);
if (!current) {
  throw new Error(`content/${settings.currentYear} was not found.`);
}
export const currentConference: Conference = current;

/** The subjects of the email links, as the site reads them. */
export const { emailSubjects } = settingsSchema.parse(settings);

// Values that settle how a page works. They are not words on the page, and
// "open" is also in the site's own "Not open yet".
const NOT_WORDS = ['id', 'speakerIds', 'status', 'category', 'type', 'tier'];

/** Every piece of text inside a part of content/, without NOT_WORDS. */
export function textsIn(part: unknown): string[] {
  if (typeof part === 'string') return [part];
  if (typeof part !== 'object' || part === null) return [];
  return Object.entries(part)
    .filter(([key]) => !NOT_WORDS.includes(key))
    .flatMap(([, value]) => textsIn(value));
}

/**
 * All the words students write: names, titles, summaries and so on. A test
 * must not fail because of what these say, only because of the site's own
 * words or how the page is laid out.
 */
export const contentTexts: string[] = textsIn([conferences, clubs, settings]);
