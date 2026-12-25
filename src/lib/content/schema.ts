// The rules for every file in content/. The build stops with a plain message
// when a file breaks one. The types at the bottom come from these rules.
import { z } from 'zod';

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  // An impossible day such as Feb 30 either fails to parse or rolls over.
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

/** A calendar day, written YYYY-MM-DD. */
const date = z
  .string()
  .refine(
    isRealDate,
    'Not a real date. Write it as YYYY-MM-DD, like 2027-03-20.'
  );

/** A time on the 24-hour clock, written HH:MM. */
const time = z
  .string()
  .regex(
    /^([01]\d|2[0-3]):[0-5]\d$/,
    'Not a 24-hour time. Write it as HH:MM, like 09:00 or 13:30.'
  );

/** For a time that is real, but surely not the one that was meant. */
const USE_24_HOURS = 'Use the 24-hour clock: 1:30 pm is 13:30.';
const EARLIEST_START = '06:00';

const text = z
  .string('Write this as text, in quotes.')
  .trim()
  .min(1, 'This is empty.')
  .refine(
    (value) => value !== '...',
    'This still says "...". Write the real text, or put // in front of the line if it can be left out.'
  );
/** Text that is not the example word from content/_template. */
const notTheExample = (example: string) =>
  text.refine(
    (value) => value !== example,
    'This is the example name. Write the real one.'
  );
const id = text;

/** Text that search results show, which needs a few words to be of use. */
const longText = (shortest: number) =>
  text.refine(
    (value) => value.replace(/\s+/g, ' ').length >= shortest,
    `This is too short for search results. Write at least ${shortest} characters: a full sentence or two.`
  );
const url = z.httpUrl('Not a full web address. It should start with https://.');

/** A file in public/, written from the site root: /img/speakers/name.webp */
const image = z
  .string()
  .startsWith(
    '/',
    'Image paths start with "/" and point inside public/, like /img/speakers/name.webp.'
  );

/** A list with at least one entry. `whenEmpty` tells the student what to do. */
const listOf = <Item extends z.ZodType>(item: Item, whenEmpty: string) =>
  z.array(item).min(1, `This list is empty. ${whenEmpty}`);

// A year's speakers, schedule and sponsors are either left out or filled in,
// so pages never show an empty section.
const optionalListOf = <Item extends z.ZodType>(item: Item) =>
  listOf(item, 'Add an entry, or remove it from index.ts.').optional();

const openStatusSchema = z
  .strictObject({
    status: z.enum(['not-open', 'open', 'closed']),
    url: url.optional(),
    deadline: date.optional(),
  })
  .refine((value) => value.status !== 'open' || value.url !== undefined, {
    error:
      'The status is "open" but there is no url. Add the link or change the status.',
  });

const venueSchema = z.strictObject({
  name: text,
  room: text.optional(),
  streetAddress: text,
  postalCode: text,
  mapUrl: url,
  mapEmbedUrl: url.optional(),
  directions: z.array(z.strictObject({ label: text, text })),
});

const eventSchema = z.strictObject({
  year: z.number().int(),
  date: date.optional(),
  city: text.optional(),
  // The page's description adds the conference's name, which makes it 50.
  summary: longText(35),
  venue: venueSchema.optional(),
  registration: openStatusSchema,
  abstracts: openStatusSchema,
  /** Who the day is for. Left off the page until it is known. */
  whoCanAttend: text.optional(),
  /** What a ticket costs. Left off the page until there is something to say. */
  cost: text.optional(),
  /** Whether people can join online. Left off the page until it is known. */
  online: text.optional(),
  /** What to send in and what presenters get, on this year's page. */
  abstractTerms: text.optional(),
  dataChallenge: z.strictObject({ title: text, text }).optional(),
});

const speakerSchema = z.strictObject({
  id,
  firstName: notTheExample('First'),
  lastName: notTheExample('Last'),
  role: text,
  organization: text,
  bio: text.optional(),
  image,
  category: z.enum(['keynote', 'panel', 'student']),
  linkedin: url.optional(),
});

const scheduleItemSchema = z
  .strictObject({
    id,
    start: time,
    end: time.optional(),
    title: text,
    description: text.optional(),
    type: z.enum(['keynote', 'panel', 'talk', 'break', 'social', 'remarks']),
    speakerIds: z.array(id),
  })
  // Times are written HH:MM, so they sort in time order as text.
  .refine(({ start }) => start >= EARLIEST_START, {
    path: ['start'],
    error: USE_24_HOURS,
  })
  .refine(({ start, end }) => end === undefined || end > start, {
    path: ['end'],
    error: `This is not after the start. ${USE_24_HOURS}`,
  });

// In time order whatever the order in the file, so every page lists the day
// as it runs. Entries that start together stay as they were written.
const scheduleSchema = optionalListOf(scheduleItemSchema).transform((items) =>
  items?.toSorted((a, b) => a.start.localeCompare(b.start))
);

const sponsorSchema = z.strictObject({
  id,
  name: text,
  tier: z.enum(['Platinum', 'Gold', 'Silver', 'Bronze', 'In-Kind']),
  logo: image,
  url,
  darkBackground: z.boolean().optional(),
});

const archiveSchema = z.strictObject({
  photos: z.array(z.strictObject({ src: image, alt: text })),
  programUrl: url.optional(),
  brochureUrl: url.optional(),
  photosUrl: url.optional(),
  youtubePlaylistId: text
    .regex(
      /^[\w-]+$/,
      'Write only the part after "list=" in the playlist link.'
    )
    .optional(),
});

export const conferenceSchema = z.strictObject({
  event: eventSchema,
  speakers: optionalListOf(speakerSchema),
  schedule: scheduleSchema.optional(),
  sponsors: optionalListOf(sponsorSchema),
  archive: archiveSchema.optional(),
});

const clubSchema = z.strictObject({
  id,
  name: text,
  fullName: text,
  university: text,
  logo: image,
  url,
});

export const clubsSchema = listOf(clubSchema, 'Add at least one club.');

const emailSubject = text
  .max(60, 'Keep it to 60 characters, so a phone shows all of it.')
  .refine(
    (value) => !/\b20\d\d\b/.test(value),
    'Leave the year out, so nobody has to change it every year.'
  );

export const settingsSchema = z.strictObject({
  currentYear: z.number().int(),
  siteUrl: url,
  shortName: text,
  name: text,
  description: longText(50),
  footerNote: text,
  email: z.email('Not an email address.'),
  emailSubjects: z.strictObject({
    sponsor: emailSubject,
    clubs: emailSubject,
    privacy: emailSubject,
    footer: emailSubject,
  }),
  sponsorPackageUrl: url,
  socials: z.strictObject({
    instagram: url,
    linkedin: url,
    x: url,
    youtube: url,
  }),
});

export type OpenStatus = z.infer<typeof openStatusSchema>;
export type Venue = z.infer<typeof venueSchema>;
export type ConferenceEvent = z.infer<typeof eventSchema>;
export type Speaker = z.infer<typeof speakerSchema>;
export type ScheduleItem = z.infer<typeof scheduleItemSchema>;
export type Sponsor = z.infer<typeof sponsorSchema>;
export type Archive = z.infer<typeof archiveSchema>;
export type Conference = z.infer<typeof conferenceSchema>;
export type Club = z.infer<typeof clubSchema>;
export type Settings = z.infer<typeof settingsSchema>;
