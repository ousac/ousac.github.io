import ArchivePhoto from '@/components/ArchivePhoto';
import Button from '@/components/Button';
import ClubList from '@/components/ClubList';
import SponsorBand from '@/components/conference/SponsorBand';
import DateComingHero from '@/components/home/DateComingHero';
import LiveHero from '@/components/home/LiveHero';
import PastHero from '@/components/home/PastHero';
import UpcomingHero from '@/components/home/UpcomingHero';
import PhaseSwitch from '@/components/PhaseSwitch';
import Section from '@/components/Section';
import { getConferencePhase } from '@/lib/conference-phase';
import {
  clubs,
  conferences,
  currentConference,
  latestSponsors,
  settings,
} from '@/lib/content';
import { finishedConferences } from '@/lib/conference';
import { highlightsOf, recordedTalksYear } from '@/lib/home';
import JsonLd from '@/components/JsonLd';
import { mailto } from '@/lib/mailto';
import { SITE_TITLE, fitDescription, pageMetadata } from '@/lib/metadata';
import { organizationJsonLd, websiteJsonLd } from '@/lib/structured-data';
import { listInWords, numberInWords } from '@/lib/words';
import { routes } from '@/lib/routes';

export const metadata = pageMetadata({
  title: SITE_TITLE,
  absoluteTitle: true,
  description: fitDescription(settings.description),
  path: routes.home,
});

// What member clubs do with each other outside the conference. OUSAC itself
// does not run competitions: member clubs and outside organizations do.
const clubActivities = [
  {
    title: 'Team up for competitions',
    text: 'Find teammates for events run by member clubs and outside organizations, such as the MLSE and Canada Basketball data challenges or the Big Data Bowl.',
  },
  {
    title: 'Share what we learn',
    text: 'Swap tutorials and workshops between clubs.',
  },
  {
    title: 'Hear from professionals',
    text: 'Attend seminars with people who work in sports analytics.',
  },
  {
    title: 'Present research',
    text: 'Share your work at our conference and others.',
  },
];

// The photo beside "Every conference so far". See ArchivePhoto.
const AUDIENCE_PHOTO = '/img/archive/2026/DSC05624.webp';

export default function Home() {
  const { event, schedule, archive } = currentConference;
  const { year } = event;
  const newsUrl = settings.socials.instagram;

  // The site is not rebuilt every day, so nothing below is decided from the
  // build date alone: the parts that depend on the date are in a PhaseSwitch
  // and the browser keeps them current.
  const initialPhase = getConferencePhase(event.date, new Date());

  /** "Every conference so far", or nothing while no conference is over. */
  const lookBack = (currentIsOver: boolean) => {
    // Oldest first, as a sentence names them.
    const years = finishedConferences(conferences, year, currentIsOver)
      .map((conference) => conference.event.year)
      .reverse();
    if (years.length === 0) return null;

    return (
      <Section>
        <div className="flex flex-wrap items-center gap-12">
          <ArchivePhoto src={AUDIENCE_PHOTO} />
          <div className="min-w-0 flex-[1_1_21.25rem]">
            {/* Each half stays together, so the line never breaks after "Every". */}
            <h2>
              <span className="inline-block">Every conference</span>{' '}
              <span className="inline-block">so far</span>
            </h2>
            <p className="mt-4.5 mb-6 max-w-[30rem]">
              Look back at OUSAC {listInWords(years)}.
            </p>
            <Button href={routes.past}>Browse past conferences</Button>
          </div>
        </div>
      </Section>
    );
  };

  // One view for every state before the conference is over, so PhaseSwitch
  // leaves it alone when the day arrives.
  const lookBackBefore = lookBack(false);

  return (
    <>
      <JsonLd data={organizationJsonLd(settings)} />
      <JsonLd data={websiteJsonLd(settings)} />

      {/* The top of the page follows the conference date. See PhaseSwitch. */}
      <PhaseSwitch
        date={event.date}
        initialPhase={initialPhase}
        views={{
          tba: <DateComingHero year={year} newsUrl={newsUrl} />,
          upcoming: (
            <UpcomingHero
              event={event}
              talksYear={recordedTalksYear(conferences, year)}
            />
          ),
          live: <LiveHero event={event} hasSchedule={Boolean(schedule)} />,
          past: (
            <PastHero
              year={year}
              date={event.date}
              {...highlightsOf(archive)}
              newsUrl={newsUrl}
            />
          ),
        }}
      />

      <Section
        tone="gold"
        title={`We’re a coalition of ${numberInWords(clubs.length)} university clubs`}
        action={
          <Button href="#clubs" variant="ink">
            Find your club
          </Button>
        }
      >
        <p className="max-w-[37.5rem] text-lg">
          The {settings.name} ({settings.shortName}) runs a yearly student
          conference. The rest of the year, our clubs learn and build together.
        </p>
      </Section>

      <Section>
        <div className="flex flex-wrap gap-x-16 gap-y-9">
          <h2 className="flex-[1_1_18.75rem]">What the clubs do together</h2>
          <ul className="grid flex-[2_1_30rem] grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-x-10 gap-y-8">
            {clubActivities.map((activity) => (
              <li key={activity.title}>
                <h3>{activity.title}</h3>
                <p className="mt-2">{activity.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section id="clubs" tone="pale" title="Find your club">
        <ClubList clubs={clubs} />
        <p className="mt-9 max-w-[38.75rem]">
          Is your university missing?{' '}
          <a
            href={mailto(settings.email, settings.emailSubjects.clubs)}
            className="font-bold"
          >
            Bring your club into the coalition
          </a>
        </p>
      </Section>

      {/* Names the years that are over, so it gains the current year the
          day after the conference, as the list at /conference/#past does. */}
      <PhaseSwitch
        date={event.date}
        initialPhase={initialPhase}
        views={{
          tba: lookBackBefore,
          upcoming: lookBackBefore,
          live: lookBackBefore,
          past: lookBack(true),
        }}
      />

      {latestSponsors.sponsors.length > 0 && (
        <SponsorBand
          year={latestSponsors.year}
          sponsors={latestSponsors.sponsors}
          buttonLabel="Become a sponsor"
        />
      )}
    </>
  );
}
