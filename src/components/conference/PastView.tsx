import Link from 'next/link';

import Button, { textLinkClass } from '@/components/Button';
import ClickToLoad from '@/components/ClickToLoad';
import DateAndPlace from '@/components/home/DateAndPlace';
import Hero from '@/components/Hero';
import PhotoGallery from '@/components/PhotoGallery';
import Section from '@/components/Section';
import SiteLink from '@/components/SiteLink';
import {
  alternateTones,
  coverPhoto,
  featuredSpeakers,
  playlistEmbedUrl,
  playlistUrl,
} from '@/lib/conference';
import { settings } from '@/lib/content';
import type { Conference } from '@/lib/content/schema';
import { highlightsOf } from '@/lib/home';
import { imageSize } from '@/lib/image-size';
import { speakersRoute } from '@/lib/routes';

import DayOverview from './DayOverview';
import PersonGrid from './PersonGrid';
import SponsorBand from './SponsorBand';
import VenueSection from './VenueSection';

type PastViewProps = {
  conference: Conference;
  /**
   * For the current year: say that recordings and photos are not posted yet
   * while the archive has neither. Earlier years just leave the section out.
   */
  awaitingHighlights?: boolean;
};

/**
 * A year's page once its conference is over: recordings, program and photos
 * first, then who spoke, how the day ran, the data challenge, the venue and
 * the sponsors. A part the year's content does not have is left out.
 */
export default async function PastView({
  conference,
  awaitingHighlights = false,
}: PastViewProps) {
  const { event, archive, speakers, schedule, sponsors } = conference;
  const { year, dataChallenge } = event;
  const { hasRecordings, hasPhotos } = highlightsOf(archive);
  const playlistId = archive?.youtubePlaylistId;
  const documents = [
    { label: 'Read the program', href: archive?.programUrl },
    { label: 'Read the brochure', href: archive?.brochureUrl },
  ].flatMap(({ label, href }) => (href ? [{ label, href }] : []));

  const hasWatchSection = Boolean(playlistId) || documents.length > 0;
  const isAwaiting = awaitingHighlights && !hasRecordings && !hasPhotos;

  // The parts in the order they appear below.
  const tones = alternateTones({
    watch: hasWatchSection,
    photos: hasPhotos,
    awaiting: isAwaiting,
    speakers: Boolean(speakers),
    day: Boolean(schedule),
    challenge: Boolean(dataChallenge),
    venue: Boolean(event.venue),
  });

  const photos = await Promise.all(
    (archive?.photos ?? []).map(async (photo) => {
      const { width, height } = await imageSize(photo.src);
      return { ...photo, width, height };
    })
  );

  return (
    <>
      <Hero
        title={`OUSAC ${year} conference`}
        lead={<DateAndPlace event={event} />}
        actions={
          (hasRecordings || hasPhotos) && (
            <>
              {hasRecordings && (
                <Button href="#highlights" variant="gold">
                  Watch the talks
                </Button>
              )}
              {hasPhotos && (
                <Button
                  href="#photos"
                  variant={hasRecordings ? 'outline' : 'gold'}
                >
                  See the photos
                </Button>
              )}
            </>
          )
        }
      >
        {event.summary}
      </Hero>

      {/* Links to #highlights land on whichever of these comes first. */}
      {(hasWatchSection || hasPhotos || isAwaiting) && (
        <div id="highlights">
          {hasWatchSection && (
            <Section
              tone={tones.watch}
              title={playlistId ? 'Watch the talks' : 'Program'}
            >
              {playlistId && (
                <div className="max-w-[50rem]">
                  <ClickToLoad
                    title={`OUSAC ${year} talks on YouTube`}
                    src={playlistEmbedUrl(playlistId)}
                    buttonLabel="Load the YouTube player"
                    fallbackHref={playlistUrl(playlistId)}
                    fallbackLabel={`Watch the ${year} talks on YouTube`}
                    poster={coverPhoto(photos)?.src}
                  />
                </div>
              )}
              {documents.length > 0 && (
                <ul className="flex flex-wrap gap-x-8">
                  {documents.map(({ label, href }) => (
                    <li key={label}>
                      <SiteLink href={href} className={textLinkClass}>
                        {label}
                      </SiteLink>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          )}

          {hasPhotos && (
            <Section id="photos" tone={tones.photos} title="Photos">
              {photos.length > 0 && (
                <PhotoGallery photos={photos} label={`OUSAC ${year} photos`} />
              )}
              {archive?.photosUrl && (
                <p className={photos.length > 0 ? 'mt-5' : undefined}>
                  <SiteLink href={archive.photosUrl} className={textLinkClass}>
                    See every photo on Google Drive
                  </SiteLink>
                </p>
              )}
            </Section>
          )}

          {isAwaiting && (
            <Section tone={tones.awaiting} title="Recordings and photos">
              <p className="max-w-[38.75rem]">
                Recordings and photos from OUSAC {year} are not posted yet.{' '}
                <SiteLink
                  href={settings.socials.instagram}
                  className="font-bold"
                >
                  News goes out on Instagram first
                </SiteLink>
                .
              </p>
            </Section>
          )}
        </div>
      )}

      {speakers && (
        <Section
          id="speakers"
          tone={tones.speakers}
          title="Speakers"
          action={
            <Link href={speakersRoute(year)} className={textLinkClass}>
              All {year} speakers
            </Link>
          }
        >
          <PersonGrid speakers={featuredSpeakers(speakers)} />
        </Section>
      )}

      {schedule && (
        <Section tone={tones.day} title="How the day ran">
          <div className="max-w-[38.75rem]">
            <DayOverview
              year={year}
              schedule={schedule}
              linkText={`Full ${year} schedule`}
            />
          </div>
        </Section>
      )}

      {dataChallenge && (
        <Section
          id="data-challenge"
          tone={tones.challenge}
          title={dataChallenge.title}
        >
          <p className="max-w-[38.75rem]">{dataChallenge.text}</p>
        </Section>
      )}

      <VenueSection event={event} tone={tones.venue} />

      {sponsors && (
        <SponsorBand
          year={year}
          sponsors={sponsors}
          buttonLabel="Become a sponsor"
        />
      )}
    </>
  );
}
