import type { ConferenceEvent } from '@/lib/content/schema';
import { formatDate } from '@/lib/dates';

/** The gold lines in the hero: the day, then the city if it is known. */
export default function DateAndPlace({ event }: { event: ConferenceEvent }) {
  return (
    <>
      {event.date && <span className="block">{formatDate(event.date)}</span>}
      {event.city && <span className="block">{event.city}, Ontario</span>}
    </>
  );
}
