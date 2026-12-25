import AllConferences from '@/components/conference/AllConferences';
import PhaseSwitch from '@/components/PhaseSwitch';
import { getConferencePhase } from '@/lib/conference-phase';
import { currentConference } from '@/lib/content';
import { pageMetadata } from '@/lib/metadata';
import { routes } from '@/lib/routes';

// True whether the current year's conference is still to come or is over.
export const metadata = pageMetadata({
  title: 'Student sports analytics conferences',
  description:
    'Every OUSAC conference, year by year: dates, speakers, schedules, recordings and photos.',
  path: routes.conferences,
});

export default function ConferencesPage() {
  const { date } = currentConference.event;
  const stillToCome = <AllConferences currentIsOver={false} />;

  // The day after the conference, the current year moves into "Past
  // conferences" by itself. See PhaseSwitch.
  return (
    <PhaseSwitch
      date={date}
      initialPhase={getConferencePhase(date, new Date())}
      views={{
        tba: stillToCome,
        upcoming: stillToCome,
        live: stillToCome,
        past: <AllConferences currentIsOver />,
      }}
    />
  );
}
