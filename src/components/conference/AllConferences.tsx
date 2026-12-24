import Image from 'next/image';
import Link from 'next/link';

import Button, { textLinkClass } from '@/components/Button';
import Hero from '@/components/Hero';
import Section from '@/components/Section';
import { coverPhoto, finishedConferences } from '@/lib/conference';
import { conferences, settings } from '@/lib/content';
import type { Conference } from '@/lib/content/schema';
import { formatDate } from '@/lib/dates';
import { imageSize } from '@/lib/image-size';
import { conferenceRoute, scheduleRoute, speakersRoute } from '@/lib/routes';

/** A year's date, place, summary and links to the pages it has. */
function YearDetails({ conference }: { conference: Conference }) {
  const { event, schedule, speakers } = conference;
  const { year } = event;
  const when = [
    event.date ? formatDate(event.date) : 'Date not announced yet',
    event.city && `${event.city}, Ontario`,
  ].filter(Boolean);

  return (
    <>
      <p className="mt-3 text-lg font-bold">{when.join(', ')}</p>
      <p className="mt-3 max-w-[31.25rem]">{event.summary}</p>
      <ul className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-1">
        <li>
          <Button href={conferenceRoute(year)}>See OUSAC {year}</Button>
        </li>
        {speakers && (
          <li>
            <Link href={speakersRoute(year)} className={textLinkClass}>
              {year} speakers
            </Link>
          </li>
        )}
        {schedule && (
          <li>
            <Link href={scheduleRoute(year)} className={textLinkClass}>
              {year} schedule
            </Link>
          </li>
        )}
      </ul>
    </>
  );
}

type AllConferencesProps = {
  /** True from the day after the current year's conference. */
  currentIsOver: boolean;
};

/**
 * The list of every conference: those still to come on top, then "Past
 * conferences". The current year moves down by itself once its day is over
 * (see PhaseSwitch on the page).
 */
export default async function AllConferences({
  currentIsOver,
}: AllConferencesProps) {
  const finished = finishedConferences(
    conferences,
    settings.currentYear,
    currentIsOver
  );
  // The current year first, then any later year that already has a folder.
  const coming = conferences
    .filter((conference) => !finished.includes(conference))
    .reverse();

  // Each past year is shown with a photo from its archive.ts.
  const past = await Promise.all(
    finished.map(async (conference) => {
      const photos = await Promise.all(
        (conference.archive?.photos ?? []).map(async (photo) => ({
          ...photo,
          ...(await imageSize(photo.src)),
        }))
      );
      return { conference, photo: coverPhoto(photos) };
    })
  );

  return (
    <>
      <Hero title="OUSAC conferences">
        Each year students present sports analytics research, hear from people
        working in the industry and meet them.
      </Hero>

      {coming.map((conference) => (
        <Section
          key={conference.event.year}
          title={`OUSAC ${conference.event.year}`}
        >
          {/* The title's own gap is wider than these few lines need. */}
          <div className="-mt-4">
            <YearDetails conference={conference} />
          </div>
        </Section>
      ))}

      {coming.length === 0 && (
        <Section title="Next conference">
          <p className="-mt-4 max-w-[31.25rem]">
            The next conference has not been announced yet.
          </p>
          <p className="mt-5">
            <Button href={settings.socials.instagram}>
              Get news on Instagram
            </Button>
          </p>
        </Section>
      )}

      {past.length > 0 && (
        <Section id="past" tone="pale" title="Past conferences">
          <ul className="grid gap-y-14">
            {past.map(({ conference, photo }) => (
              <li
                key={conference.event.year}
                className="flex flex-wrap items-center gap-x-12 gap-y-6"
              >
                {photo && (
                  // A tall photo is cut to this wide shape from near its
                  // top, where the faces usually are.
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    width={photo.width}
                    height={photo.height}
                    className={`bg-ink/10 aspect-3/2 w-full min-w-0 flex-[1_1_21.25rem] object-cover ${
                      photo.height > photo.width ? 'object-[50%_22%]' : ''
                    }`}
                  />
                )}
                <div className="min-w-0 flex-[1_1_21.25rem]">
                  <h3>OUSAC {conference.event.year}</h3>
                  <YearDetails conference={conference} />
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
