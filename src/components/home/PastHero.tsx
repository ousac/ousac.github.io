import Button from '@/components/Button';
import Hero from '@/components/Hero';
import { formatDate } from '@/lib/dates';
import { conferenceRoute, routes } from '@/lib/routes';

type PastHeroProps = {
  year: number;
  /** The conference day, as YYYY-MM-DD. */
  date?: string;
  /** True once this year's recorded talks have been added. */
  hasRecordings: boolean;
  /** True once this year's photos have been added. */
  hasPhotos: boolean;
  /** Where news about the next conference is posted. */
  newsUrl: string;
};

// The hero only promises what the archive holds.
function highlightsText(hasRecordings: boolean, hasPhotos: boolean): string {
  if (hasRecordings && hasPhotos) {
    return 'Missed it, or want to see a talk again? Recordings and photos from the day are here.';
  }
  if (hasRecordings) {
    return 'Missed it, or want to see a talk again? Recordings are here.';
  }
  if (hasPhotos) return 'Photos from the day are here.';
  return 'Recordings and photos will be posted here soon.';
}

/** Leads the homepage from the day after the conference. */
export default function PastHero({
  year,
  date,
  hasRecordings,
  hasPhotos,
  newsUrl,
}: PastHeroProps) {
  return (
    <Hero
      fillsPhoneScreen
      title={`Thanks for coming to OUSAC ${year}`}
      lead={
        hasRecordings && hasPhotos
          ? 'Talks and photos'
          : date && formatDate(date)
      }
      actions={
        <>
          {hasRecordings || hasPhotos ? (
            <Button href={`${conferenceRoute(year)}#highlights`} variant="gold">
              See OUSAC {year} highlights
            </Button>
          ) : (
            <Button href={routes.past} variant="gold">
              Browse past conferences
            </Button>
          )}
          <Button href={newsUrl} variant="outline">
            Get news about next year
          </Button>
        </>
      }
    >
      {highlightsText(hasRecordings, hasPhotos)}
    </Hero>
  );
}
