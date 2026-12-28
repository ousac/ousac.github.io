import Link from 'next/link';
import type { ReactNode } from 'react';

import type { ConferenceEvent, OpenStatus } from '@/lib/content/schema';
import { formatDate } from '@/lib/dates';
import { scheduleRoute } from '@/lib/routes';

import SiteLink from './SiteLink';

type StatusListProps = {
  event: ConferenceEvent;
  /** True when this year's schedule page exists. */
  hasSchedule: boolean;
  /**
   * On the conference day the page changes by itself, perhaps with content
   * nobody has edited for months. So rows that were only true beforehand
   * ("Not open yet", a form whose deadline has passed, "Published closer to
   * the day", the cost, plans for who can attend and joining
   * online) are left out, and so is the venue, which has its own section on
   * the page.
   */
  onTheDay?: boolean;
};

// Tall enough to tap (44px) without making the row taller: the extra height
// overlaps the row's own padding.
const linkClass = '-my-2.5 inline-block py-2.5';

function openStatus(
  { status, url, deadline }: OpenStatus,
  linkText: string,
  notOpenText: string
): ReactNode {
  if (status === 'closed') return 'Closed.';
  if (status === 'not-open' || !url) return notOpenText;
  return (
    <>
      Open.{' '}
      <SiteLink href={url} className={linkClass}>
        {linkText}
      </SiteLink>
      {deadline && <> by {formatDate(deadline)}, Toronto time</>}.
    </>
  );
}

function venueText({ venue, city }: ConferenceEvent): string {
  if (!venue) {
    return city
      ? `${city}. The building will be announced.`
      : 'Not announced yet.';
  }
  return [venue.name, venue.room, venue.streetAddress, city]
    .filter(Boolean)
    .join(', ');
}

/** True on the conference day for a form nobody closed after its deadline. */
const deadlineHasPassed = ({ date }: ConferenceEvent, form: OpenStatus) =>
  Boolean(date && form.deadline && form.deadline < date);

type Row = { label: string; value: ReactNode };

/** The rows of the list. Empty when there is nothing true to say. */
export function statusRows({
  event,
  hasSchedule,
  onTheDay = false,
}: StatusListProps): Row[] {
  const rows: (Row & { stillTrueOnTheDay: boolean })[] = [
    {
      label: 'Registration',
      value: openStatus(
        event.registration,
        'Register',
        'Not open yet. News goes out on Instagram first.'
      ),
      stillTrueOnTheDay:
        event.registration.status === 'closed' ||
        (event.registration.status === 'open' &&
          !deadlineHasPassed(event, event.registration)),
    },
    { label: 'Cost', value: event.cost, stillTrueOnTheDay: false },
    {
      label: 'Who can attend',
      value: event.whoCanAttend,
      stillTrueOnTheDay: false,
    },
    { label: 'Online', value: event.online, stillTrueOnTheDay: false },
    {
      label: 'Abstracts',
      value: openStatus(event.abstracts, 'Submit an abstract', 'Not open yet.'),
      // Nobody can send in a talk for a day that has begun.
      stillTrueOnTheDay: event.abstracts.status === 'closed',
    },
    {
      label: 'Venue',
      value: venueText(event),
      // The venue section just below says more.
      stillTrueOnTheDay: false,
    },
    {
      label: 'Program',
      value: hasSchedule ? (
        <Link href={scheduleRoute(event.year)} className={linkClass}>
          See the schedule
        </Link>
      ) : (
        'Published closer to the day.'
      ),
      stillTrueOnTheDay: hasSchedule,
    },
  ];

  return rows.filter(
    (row) => row.value && (!onTheDay || row.stillTrueOnTheDay)
  );
}

/** "Where things stand" for one year: registration, who can attend and so on. */
export default function StatusList(props: StatusListProps) {
  const rows = statusRows(props);
  if (rows.length === 0) return null;

  return (
    <dl>
      {rows.map((row) => (
        <div
          key={row.label}
          className="border-ink/25 flex flex-wrap gap-x-6 gap-y-0.5 border-b py-3.5"
        >
          <dt className="flex-[0_0_8.125rem] font-bold">{row.label}</dt>
          <dd className="flex-[1_1_15rem] wrap-anywhere">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
