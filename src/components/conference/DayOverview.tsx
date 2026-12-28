import Link from 'next/link';

import { textLinkClass } from '@/components/Button';
import ScheduleList from '@/components/ScheduleList';
import { dayOverview } from '@/lib/conference';
import type { ScheduleItem } from '@/lib/content/schema';
import { scheduleRoute } from '@/lib/routes';

type DayOverviewProps = {
  /** The year the schedule belongs to. */
  year: number;
  schedule: ScheduleItem[];
  /** The link to the whole schedule, such as "Full 2026 schedule". */
  linkText: string;
};

/** A year's day at a glance, with a link to its full schedule. */
export default function DayOverview({
  year,
  schedule,
  linkText,
}: DayOverviewProps) {
  return (
    <>
      <ScheduleList items={dayOverview(schedule)} speakers={[]} compact />
      <p className="mt-3">
        <Link href={scheduleRoute(year)} className={textLinkClass}>
          {linkText}
        </Link>
      </p>
    </>
  );
}
