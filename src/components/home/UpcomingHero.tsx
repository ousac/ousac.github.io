import Button from '@/components/Button';
import Hero from '@/components/Hero';
import type { ConferenceEvent } from '@/lib/content/schema';
import { formatDate } from '@/lib/dates';
import { conferenceRoute } from '@/lib/routes';

import DateAndPlace from './DateAndPlace';

type UpcomingHeroProps = {
  event: ConferenceEvent;
  /**
   * The newest earlier year with recorded talks, if there is one. Offered
   * until registration or abstracts open; the hero keeps to two buttons.
   */
  talksYear?: number;
};

function registrationNote({
  status,
  deadline,
}: ConferenceEvent['registration']) {
  if (status === 'not-open') return 'Registration has not opened yet.';
  if (status === 'closed') return 'Registration is closed.';
  return deadline && `Register by ${formatDate(deadline)}, Toronto time.`;
}

/** Leads the homepage before the conference day. */
export default function UpcomingHero({ event, talksYear }: UpcomingHeroProps) {
  const { abstracts, registration, year } = event;
  // The form's address while registration is open.
  const registerUrl = registration.status === 'open' && registration.url;
  // How presenting works comes first; the form is one click further.
  const presentButton = abstracts.status === 'open' && abstracts.url && (
    <Button href={`${conferenceRoute(year)}#present`} variant="outline">
      Present your research
    </Button>
  );

  return (
    <Hero
      fillsPhoneScreen
      title="Ontario’s student sports analytics conference"
      lead={<DateAndPlace event={event} />}
      actions={
        registerUrl ? (
          <>
            <Button href={registerUrl} variant="gold">
              Register
            </Button>
            {presentButton || (
              <Button href={conferenceRoute(year)} variant="outline">
                See conference details
              </Button>
            )}
          </>
        ) : (
          <>
            <Button href={conferenceRoute(year)} variant="gold">
              See conference details
            </Button>
            {presentButton ||
              (talksYear && (
                <Button
                  href={`${conferenceRoute(talksYear)}#highlights`}
                  variant="outline"
                >
                  Watch the {talksYear} talks
                </Button>
              ))}
          </>
        )
      }
      note={registrationNote(registration)}
    >
      Hear from industry professionals, see student research and meet people who
      work in sports analytics.
    </Hero>
  );
}
