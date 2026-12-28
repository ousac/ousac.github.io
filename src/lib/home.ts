// What the homepage works out from the content. No file access here, so the
// browser tests use these too and always agree with the page.
import type { Archive, Conference } from './content/schema';

/** What a year's archive really holds, so the page never promises more. */
export function highlightsOf(archive: Archive | undefined): {
  hasRecordings: boolean;
  hasPhotos: boolean;
} {
  return {
    hasRecordings: Boolean(archive?.youtubePlaylistId),
    hasPhotos: Boolean(archive?.photos.length || archive?.photosUrl),
  };
}

/** The newest year before `year` with recorded talks, if there is one. */
export function recordedTalksYear(
  conferences: Conference[],
  year: number
): number | undefined {
  const years = conferences
    .filter(
      ({ event, archive }) =>
        event.year < year && highlightsOf(archive).hasRecordings
    )
    .map(({ event }) => event.year);
  return years.length > 0 ? Math.max(...years) : undefined;
}
