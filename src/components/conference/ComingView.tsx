import Link from 'next/link';

import ArchivePhoto from '@/components/ArchivePhoto';
import Button, { textLinkClass } from '@/components/Button';
import DateAndPlace from '@/components/home/DateAndPlace';
import Hero from '@/components/Hero';
import Section from '@/components/Section';
import StatusList, { statusRows } from '@/components/StatusList';
import {
  abstractTermsFor,
  alternateTones,
  featuredSpeakers,
  newestWith,
} from '@/lib/conference';
import type { ConferencePhase } from '@/lib/conference-phase';
import { conferences, settings } from '@/lib/content';
import type { Conference, ConferenceEvent } from '@/lib/content/schema';
import { formatDate } from '@/lib/dates';
import { scheduleRoute, speakersRoute } from '@/lib/routes';

import DayOverview from './DayOverview';
import PersonGrid from './PersonGrid';
import SponsorBand from './SponsorBand';
import VenueSection from './VenueSection';

type ComingViewProps = {
  conference: Conference;
  /** Before the day, on the day, or with no date yet. */
  phase: Exclude<ConferencePhase, 'past'>;
};

// The photo beside "Present your research". See ArchivePhoto.
const PRESENT_PHOTO = '/img/archive/2026/DSC05762.webp';

function ComingHero({
  event,
  phase,
  hasSchedule,
}: {
  event: ConferenceEvent;
  phase: ComingViewProps['phase'];
  hasSchedule: boolean;
}) {
  const { year, registration } = event;

  if (phase === 'live') {
    return (
      <Hero
        title={`OUSAC ${year} is today`}
        lead={<DateAndPlace event={event} />}
        actions={
          hasSchedule && (
            <Button href={scheduleRoute(year)} variant="gold">
              See today’s schedule
            </Button>
          )
        }
      >
        {hasSchedule
          ? 'Doors, talks and breaks are all listed in Toronto time.'
          : event.summary}
      </Hero>
    );
  }

  return (
    <Hero
      title={`OUSAC ${year} conference`}
      lead={
        <>
          {phase === 'tba' && (
            <span className="block">Date not announced yet</span>
          )}
          <DateAndPlace event={event} />
        </>
      }
      actions={
        (registration.status === 'open' && registration.url && (
          <Button href={registration.url} variant="gold">
            Register
          </Button>
        )) ||
        (registration.status === 'not-open' && (
          <Button href={settings.socials.instagram} variant="gold">
            Get registration news on Instagram
          </Button>
        ))
      }
      note={
        (registration.status === 'closed' && 'Registration is closed.') ||
        (registration.status === 'open' &&
          registration.deadline &&
          `Register by ${formatDate(registration.deadline)}, Toronto time.`)
      }
    >
      {event.summary}
    </Hero>
  );
}

/** How to send in research, with whether abstracts are open. */
function PresentSection({
  event,
  tone,
}: {
  event: ConferenceEvent;
  tone?: 'white' | 'pale';
}) {
  const { year, abstracts } = event;
  const terms = abstractTermsFor(conferences, year, settings.currentYear);

  return (
    <Section id="present" tone={tone}>
      <div className="flex flex-wrap items-center gap-12">
        <div className="flex-[1_1_21.25rem]">
          <h2>Present your research</h2>
          {/* An earlier year's terms are never shown as this year's. */}
          {terms && terms.year !== year && (
            <p className="mt-4.5 font-bold">
              This is how it worked in {terms.year}.
            </p>
          )}
          {terms && <p className="mt-4.5 max-w-[31.25rem]">{terms.terms}</p>}
          {abstracts.status === 'open' && abstracts.url ? (
            <>
              <p className="mt-6">
                <Button href={abstracts.url}>Submit an abstract</Button>
              </p>
              {abstracts.deadline && (
                <p className="mt-4">
                  Send it by {formatDate(abstracts.deadline)}, Toronto time.
                </p>
              )}
            </>
          ) : (
            <p className="mt-4.5">
              Abstracts for OUSAC {year} are{' '}
              {abstracts.status === 'closed' ? 'closed' : 'not open yet'}.
            </p>
          )}
        </div>
        <ArchivePhoto src={PRESENT_PHOTO} />
      </div>
    </Section>
  );
}

/**
 * A year's page until its conference day is over: where things stand, the
 * day, the speakers, the venue and how to present. A year with no schedule,
 * speakers or sponsors of its own yet shows the newest finished year's.
 *
 * The page turns to 'live' by itself, perhaps with content nobody has edited
 * for months. So on the day it only says what is still true: no "not open
 * yet", no call for abstracts, no other year's schedule or speakers.
 */
export default function ComingView({ conference, phase }: ComingViewProps) {
  const { event } = conference;
  const { year } = event;
  const onTheDay = phase === 'live';
  const hasSchedule = Boolean(conference.schedule);

  const sourceOf = (part: 'schedule' | 'speakers') =>
    onTheDay
      ? conference[part] && conference
      : newestWith(conferences, year, part, settings.currentYear);
  const dayYear = sourceOf('schedule');
  const speakerYear = sourceOf('speakers');
  const sponsorYear = newestWith(
    conferences,
    year,
    'sponsors',
    settings.currentYear
  );
  const hasStatus = statusRows({ event, hasSchedule, onTheDay }).length > 0;

  // The parts in the order they appear below.
  const tones = alternateTones({
    status: hasStatus || Boolean(dayYear?.schedule),
    speakers: Boolean(speakerYear?.speakers),
    challenge: Boolean(event.dataChallenge),
    venue: Boolean(event.venue),
    present: !onTheDay,
  });

  return (
    <>
      <ComingHero event={event} phase={phase} hasSchedule={hasSchedule} />

      {(hasStatus || dayYear?.schedule) && (
        <Section id="register" tone={tones.status}>
          <div className="flex flex-wrap gap-x-18 gap-y-12">
            {hasStatus && (
              <div className="min-w-0 flex-[1_1_23.75rem]">
                <h2 className="mb-6">Where things stand</h2>
                <StatusList
                  event={event}
                  hasSchedule={hasSchedule}
                  onTheDay={onTheDay}
                />
              </div>
            )}
            {dayYear?.schedule && (
              <div className="min-w-0 flex-[1_1_23.75rem]">
                <h2 className="mb-6">
                  {(onTheDay && 'Today’s schedule') ||
                    (dayYear === conference
                      ? 'The day'
                      : `How ${dayYear.event.year} ran`)}
                </h2>
                <DayOverview
                  year={dayYear.event.year}
                  schedule={dayYear.schedule}
                  linkText={
                    dayYear === conference
                      ? 'Full schedule'
                      : `Full ${dayYear.event.year} schedule`
                  }
                />
              </div>
            )}
          </div>
        </Section>
      )}

      {speakerYear?.speakers && (
        <Section
          id="speakers"
          tone={tones.speakers}
          title={
            speakerYear === conference
              ? 'Speakers'
              : `Who spoke in ${speakerYear.event.year}`
          }
          action={
            <Link
              href={speakersRoute(speakerYear.event.year)}
              className={textLinkClass}
            >
              All {speakerYear.event.year} speakers
            </Link>
          }
        >
          <PersonGrid speakers={featuredSpeakers(speakerYear.speakers)} />
        </Section>
      )}

      {event.dataChallenge && (
        <Section
          id="data-challenge"
          tone={tones.challenge}
          title={event.dataChallenge.title}
        >
          <p className="max-w-[38.75rem]">{event.dataChallenge.text}</p>
        </Section>
      )}

      <VenueSection event={event} tone={tones.venue} roomPending={!onTheDay} />

      {!onTheDay && <PresentSection event={event} tone={tones.present} />}

      {sponsorYear?.sponsors && (
        <SponsorBand
          year={sponsorYear.event.year}
          sponsors={sponsorYear.sponsors}
          // No pitch for a conference that is already under way.
          buttonLabel={onTheDay ? undefined : `Sponsor OUSAC ${year}`}
        />
      )}
    </>
  );
}
