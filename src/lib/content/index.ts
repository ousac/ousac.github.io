// Loads everything in content/ and checks it. Uses the file system, so import
// this from server code only; pass plain props to client components.
//
// Adding a year: copy content/_template to content/<year>, then add it to the
// two marked places below.
import 'server-only';

import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import type { z } from 'zod';

import * as conference2025 from '@content/2025';
import * as conference2026 from '@content/2026';
import * as conference2027 from '@content/2027'; // 1. import the new year here
import clubsInput from '@content/clubs';
import settingsInput from '@content/settings';

import { newestWith } from '../conference';
import {
  clubsSchema,
  conferenceSchema,
  settingsSchema,
  type Club,
  type Conference,
  type Settings,
  type Sponsor,
} from './schema';

// Folder name -> what that folder's index.ts exports.
const yearFolders: Record<string, unknown> = {
  '2027': conference2027, // 2. and list it here
  '2026': conference2026,
  '2025': conference2025,
};

type ImageExists = (publicPath: string) => boolean;

const isRecord = (value: unknown): value is Record<PropertyKey, unknown> =>
  typeof value === 'object' && value !== null;

/** A mistake in content/. Its message is written for the person editing the files. */
export class ContentError extends Error {
  name = 'ContentError';
}

/** Stops the build and lists `problems` for the person editing the files. */
export function fail(problems: string[]): never {
  throw new ContentError(
    `The content has ${problems.length === 1 ? 'a problem' : 'problems'}:\n` +
      problems.map((problem) => `  - ${problem}`).join('\n')
  );
}

/**
 * Checks `input` against its rules and turns each broken rule into a plain
 * message. Pass one file name, or a function when the first key of the
 * problem's location says which file it is in (as in a year's index.ts).
 */
function parseContent<Schema extends z.ZodType>(
  schema: Schema,
  input: unknown,
  file: string | ((key: PropertyKey | undefined) => string)
): z.infer<Schema> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  return fail(
    result.error.issues.flatMap((issue) => {
      const inOneFile = typeof file === 'string';
      const fileName = inOneFile ? file : file(issue.path[0]);

      // Walk to the bad value, naming each step: `entry 3 (id "s3") > image`.
      let value = input;
      const steps: string[] = [];
      for (const [depth, key] of issue.path.entries()) {
        value = isRecord(value) ? value[key] : undefined;
        if (depth === 0 && !inOneFile) continue; // already named by the file
        if (typeof key !== 'number') {
          steps.push(String(key));
        } else {
          const entryId = isRecord(value) ? value.id : undefined;
          steps.push(
            `entry ${key + 1}` +
              (typeof entryId === 'string' ? ` (id "${entryId}")` : '')
          );
        }
      }
      const where = steps.join(' > ') || 'this file';

      if (issue.code === 'unrecognized_keys') {
        const prefix = steps.length > 0 ? `${where} > ` : '';
        return issue.keys.map(
          (key) =>
            `${fileName}: ${prefix}"${key}" is not a field that can be used here. Check the spelling.`
        );
      }

      if (value === undefined) return `${fileName}: ${where} is missing.`;
      const shown = isRecord(value) ? '' : ` ${JSON.stringify(value)}`;
      const advice =
        issue.code === 'invalid_value'
          ? `Use one of ${issue.values.map((choice) => JSON.stringify(choice)).join(', ')}.`
          : issue.message;
      return `${fileName}: ${where}${shown}: ${advice}`;
    })
  );
}

/** The values that are in the list more than one time, each named once. */
function repeated<Value>(values: Value[]): Value[] {
  return [
    ...new Set(
      values.filter((value, index) => values.indexOf(value) !== index)
    ),
  ];
}

const repeatedIds = (entries: { id: string }[] = []): string[] =>
  repeated(entries.map((entry) => entry.id));

const missingImage = (file: string, publicPath: string) =>
  `${file}: image "${publicPath}" does not exist: there is no public${publicPath}. Put the original in originals/ and run "npm run images", or fix the path.`;

/**
 * Checks one year. `input` is what the year's index.ts exports. `folderName`
 * is the folder it came from; when given, it must match the event's year.
 */
export function validateConference(
  input: unknown,
  imageExists: ImageExists,
  folderName?: string
): Conference {
  const year =
    isRecord(input) && isRecord(input.event) ? input.event.year : undefined;
  const folder = `content/${folderName ?? (typeof year === 'number' ? year : 'unknown-year')}`;

  const conference = parseContent(conferenceSchema, input, (key) =>
    key === undefined ? `${folder}/index.ts` : `${folder}/${String(key)}.ts`
  );
  const { event, speakers, schedule, sponsors, archive } = conference;
  const problems: string[] = [];

  if (folderName !== undefined && folderName !== String(event.year)) {
    problems.push(
      `${folder}/event.ts: year is ${event.year}, but the folder is named ${folderName}. Change one so they match.`
    );
  }

  if (event.date && !event.date.startsWith(`${event.year}-`)) {
    problems.push(
      `${folder}/event.ts: date "${event.date}": The date is in a different year from \`year\`. Change one so they match.`
    );
  }

  for (const [file, entries] of Object.entries({
    speakers,
    schedule,
    sponsors,
  })) {
    for (const id of repeatedIds(entries)) {
      problems.push(
        `${folder}/${file}.ts: id "${id}" is used more than one time. Give each entry its own id.`
      );
    }
  }

  for (const alt of repeated(archive?.photos.map((photo) => photo.alt) ?? [])) {
    problems.push(
      `${folder}/archive.ts: alt "${alt}" is used for more than one photo. Say what is different in each.`
    );
  }

  const speakerIds = new Set(speakers?.map((speaker) => speaker.id));
  for (const item of schedule ?? []) {
    for (const speakerId of item.speakerIds) {
      if (!speakerIds.has(speakerId)) {
        problems.push(
          `${folder}/schedule.ts: "${item.title}" lists speaker "${speakerId}", but speakers.ts has no speaker with that id.`
        );
      }
    }
  }

  const images = [
    ...(speakers ?? []).map((speaker) => ['speakers', speaker.image]),
    ...(sponsors ?? []).map((sponsor) => ['sponsors', sponsor.logo]),
    ...(archive?.photos ?? []).map((photo) => ['archive', photo.src]),
  ];
  for (const [file, publicPath] of images) {
    if (!imageExists(publicPath)) {
      problems.push(missingImage(`${folder}/${file}.ts`, publicPath));
    }
  }

  if (problems.length > 0) fail(problems);
  return conference;
}

/** Checks that the years fit together and with settings.ts. */
export function validateSite(
  settings: Settings,
  conferences: Conference[]
): void {
  const years = conferences.map((conference) => conference.event.year);
  const problems: string[] = [];

  if (!years.includes(settings.currentYear)) {
    problems.push(
      `content/settings.ts: currentYear is ${settings.currentYear}, but no content/${settings.currentYear} folder is loaded. ` +
        `Copy content/_template to content/${settings.currentYear} and add it to src/lib/content/index.ts.`
    );
  }

  // Next.js cannot build a kind of page that no year has.
  for (const [part, words] of [
    ['schedule', 'a schedule'],
    ['speakers', 'speakers'],
  ] as const) {
    if (!conferences.some((conference) => conference[part])) {
      problems.push(
        `content/: no year has ${words}, and the site needs at least one that does. Bring back ${part}.ts in a past year, and its line in that year's index.ts.`
      );
    }
  }

  for (const year of repeated(years)) {
    problems.push(
      `content/${year}/event.ts: more than one folder says its year is ${year}. Check \`year\` in each folder's event.ts.`
    );
  }

  if (problems.length > 0) fail(problems);
}

/** The files of a year that its index.ts may switch on. */
const PARTS = ['speakers', 'schedule', 'sponsors', 'archive'];

/**
 * Finds files in content/ that the site does not show, in case someone
 * forgot a step: a year that is not listed at the top of this file, and a
 * file that its year's index.ts does not switch on. Neither is a mistake for
 * sure, so these are warnings.
 */
export function findUnusedContent(
  contentFolder: string,
  listed: Record<string, unknown>
): string[] {
  const years = readdirSync(contentFolder)
    .filter((name) => /^\d{4}$/.test(name))
    .sort();

  return years.flatMap((year) => {
    const folder = `content/${year}`;
    if (!(year in listed)) {
      return `${folder} is there, but the site does not show it. To switch it on, add it to src/lib/content/index.ts: see "Start a new year" in DEVELOPMENT.md.`;
    }
    const parts = listed[year];
    return PARTS.filter(
      (part) =>
        existsSync(path.join(contentFolder, year, `${part}.ts`)) &&
        !(isRecord(parts) && part in parts)
    ).map(
      (part) =>
        `${folder}/${part}.ts is there, but it is not switched on, so the site does not show it. When it is ready, remove the // in front of its line in ${folder}/index.ts.`
    );
  });
}

/** What `npm run check-content` warns about. */
export const unusedContent = () =>
  findUnusedContent(path.join(process.cwd(), 'content'), yearFolders);

/**
 * True if `publicPath` ('/img/speakers/name.webp') is a file in public/, with
 * the same capital letters. A Mac ignores letter case but the live server
 * does not, so each part of the path is matched exactly.
 */
export const imageExistsInPublic: ImageExists = (publicPath) => {
  const parts = publicPath.split('/').filter(Boolean);
  let folder = path.join(process.cwd(), 'public');

  for (const [index, part] of parts.entries()) {
    const match = readdirSync(folder, { withFileTypes: true }).find(
      (entry) => entry.name === part
    );
    if (!match) return false;
    if (index === parts.length - 1) return match.isFile();
    if (!match.isDirectory()) return false;
    folder = path.join(folder, part);
  }
  return false;
};

function loadClubs(): Club[] {
  const file = 'content/clubs.ts';
  const clubs = parseContent(clubsSchema, clubsInput, file);

  const problems = [
    ...repeatedIds(clubs).map(
      (id) =>
        `${file}: id "${id}" is used more than one time. Give each club its own id.`
    ),
    ...clubs
      .filter((club) => !imageExistsInPublic(club.logo))
      .map((club) => missingImage(file, club.logo)),
  ];
  if (problems.length > 0) fail(problems);
  return clubs;
}

export const settings: Settings = parseContent(
  settingsSchema,
  settingsInput,
  'content/settings.ts'
);

export const clubs: Club[] = loadClubs();

/** Every conference year, newest first. */
export const conferences: Conference[] = Object.entries(yearFolders)
  .map(([folderName, folder]) =>
    validateConference(folder, imageExistsInPublic, folderName)
  )
  .sort((a, b) => b.event.year - a.event.year);

validateSite(settings, conferences);

export function getConference(year: number): Conference | undefined {
  return conferences.find((conference) => conference.event.year === year);
}

// validateSite has just confirmed that this year exists.
export const currentConference = getConference(
  settings.currentYear
) as Conference;

// A year after the current one, prepared early, is not looked at.
const newestWithSponsors = newestWith(
  conferences,
  settings.currentYear,
  'sponsors',
  settings.currentYear
);

/** Sponsors from the newest year that has any; an empty list if no year does. */
export const latestSponsors: { year: number; sponsors: Sponsor[] } = {
  year: newestWithSponsors?.event.year ?? settings.currentYear,
  sponsors: newestWithSponsors?.sponsors ?? [],
};
