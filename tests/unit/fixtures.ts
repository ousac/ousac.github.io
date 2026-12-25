// Made-up content and small tools shared by the unit tests.
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import type { Conference, ConferenceEvent } from '@/lib/content/schema';

/**
 * A made-up conference year with only what every year must have. `parts`
 * adds its speakers, schedule, sponsors or archive, and `details` adds to
 * its event: year(2027, { schedule }, { venue }).
 */
export const year = (
  value: number,
  parts: Partial<Conference> = {},
  details: Partial<ConferenceEvent> = {}
): Conference => ({
  event: {
    year: value,
    summary: 'A conference.',
    registration: { status: 'closed' },
    abstracts: { status: 'closed' },
    ...details,
  },
  ...parts,
});

/** The text a visitor reads, with tags removed. */
export const textOf = (element: ReactElement) =>
  renderToStaticMarkup(element)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
