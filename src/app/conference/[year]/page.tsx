import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import JsonLd from '@/components/JsonLd';
import ComingView from '@/components/conference/ComingView';
import PastView from '@/components/conference/PastView';
import PhaseSwitch from '@/components/PhaseSwitch';
import { getConferencePhase } from '@/lib/conference-phase';
import { conferences, getConference, settings } from '@/lib/content';
import {
  conferenceDescription,
  pageMetadata,
  shareImage,
} from '@/lib/metadata';
import { conferenceRoute } from '@/lib/routes';
import { eventJsonLd } from '@/lib/structured-data';

type Props = { params: Promise<{ year: string }> };

// One page per folder in content/. Any other year is "not found".
export const dynamicParams = false;
export const generateStaticParams = () =>
  conferences.map(({ event }) => ({ year: String(event.year) }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const conference = getConference(Number((await params).year));
  if (!conference) return {};
  const { year } = conference.event;
  return pageMetadata({
    title: `${settings.shortName} ${year} sports analytics conference`,
    absoluteTitle: true,
    description: conferenceDescription(conference.event),
    path: conferenceRoute(year),
    year,
  });
}

export default async function ConferencePage({ params }: Props) {
  const conference = getConference(Number((await params).year));
  if (!conference) notFound();
  const { year, date } = conference.event;

  // The same for every state of the page, so it sits outside PhaseSwitch.
  const eventData = eventJsonLd(conference, settings, shareImage(year).url);
  const structuredData = eventData && <JsonLd data={eventData} />;

  // Years before the current one are over for good.
  if (year < settings.currentYear) {
    return (
      <>
        {structuredData}
        <PastView conference={conference} />
      </>
    );
  }

  // The current year follows its date: the page turns into a finished year
  // by itself the day after the conference. See PhaseSwitch.
  return (
    <>
      {structuredData}
      <PhaseSwitch
        date={date}
        initialPhase={getConferencePhase(date, new Date())}
        views={{
          tba: <ComingView conference={conference} phase="tba" />,
          upcoming: <ComingView conference={conference} phase="upcoming" />,
          live: <ComingView conference={conference} phase="live" />,
          past: <PastView conference={conference} awaitingHighlights />,
        }}
      />
    </>
  );
}
