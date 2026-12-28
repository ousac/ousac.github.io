import Button from '@/components/Button';
import Hero from '@/components/Hero';
import type { ConferenceEvent } from '@/lib/content/schema';
import { conferenceRoute, scheduleRoute } from '@/lib/routes';

import DateAndPlace from './DateAndPlace';

type LiveHeroProps = {
  event: ConferenceEvent;
  /** True when this year's schedule page exists. */
  hasSchedule: boolean;
};

/** Leads the homepage on the conference day. */
export default function LiveHero({ event, hasSchedule }: LiveHeroProps) {
  const { year } = event;

  return (
    <Hero
      fillsPhoneScreen
      title={`OUSAC ${year} is today`}
      lead={<DateAndPlace event={event} />}
      actions={
        hasSchedule ? (
          <Button href={scheduleRoute(year)} variant="gold">
            See today’s schedule
          </Button>
        ) : (
          <Button href={conferenceRoute(year)} variant="gold">
            See conference details
          </Button>
        )
      }
    >
      {hasSchedule && 'Doors, talks and breaks are all listed in Toronto time.'}
    </Hero>
  );
}
