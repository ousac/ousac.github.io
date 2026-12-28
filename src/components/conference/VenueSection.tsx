import { textLinkClass } from '@/components/Button';
import ClickToLoad from '@/components/ClickToLoad';
import Section from '@/components/Section';
import SiteLink from '@/components/SiteLink';
import type { ConferenceEvent } from '@/lib/content/schema';

type VenueSectionProps = {
  event: ConferenceEvent;
  tone?: 'white' | 'pale';
  /** True before the conference: a missing room is still to be announced. */
  roomPending?: boolean;
};

/** Where a year's conference is held and how to get there. Nothing without a venue. */
export default function VenueSection({
  event,
  tone,
  roomPending = false,
}: VenueSectionProps) {
  const { venue, city } = event;
  if (!venue) return null;

  const address = [venue.streetAddress, city, venue.postalCode]
    .filter(Boolean)
    .join(', ');

  return (
    <Section id="venue" tone={tone} title="Venue">
      <div className="flex flex-wrap gap-x-16 gap-y-9">
        <div className="min-w-0 flex-[1_1_21.25rem]">
          <p className="text-lg font-bold">{venue.name}</p>
          {venue.room && <p>Room {venue.room}</p>}
          {!venue.room && roomPending && <p>The room is not announced yet.</p>}
          <p>{address}</p>

          {venue.directions.length > 0 && (
            <dl className="mt-6">
              {venue.directions.map((way) => (
                <div
                  key={way.label}
                  className="border-ink/25 flex flex-wrap gap-x-6 gap-y-0.5 border-b py-3.5"
                >
                  <dt className="flex-[0_0_8.125rem] font-bold">{way.label}</dt>
                  <dd className="flex-[1_1_12rem] wrap-anywhere">{way.text}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <div className="min-w-0 flex-[1_1_21.25rem]">
          {venue.mapEmbedUrl ? (
            <ClickToLoad
              title={`Map of ${venue.name}`}
              src={venue.mapEmbedUrl}
              shape="map"
              buttonLabel="Load the Google map"
              fallbackHref={venue.mapUrl}
              fallbackLabel="Open in Google Maps"
            />
          ) : (
            <SiteLink href={venue.mapUrl} className={textLinkClass}>
              Open in Google Maps
            </SiteLink>
          )}
        </div>
      </div>
    </Section>
  );
}
