import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { textLinkClass } from '@/components/Button';
import Hero from '@/components/Hero';
import ScheduleList from '@/components/ScheduleList';
import Section from '@/components/Section';
import { conferences, getConference, settings } from '@/lib/content';
import { formatDate } from '@/lib/dates';
import { pageMetadata } from '@/lib/metadata';
import { conferenceRoute, scheduleRoute, speakersRoute } from '@/lib/routes';

type Props = { params: Promise<{ year: string }> };

// Only years with a schedule.ts get this page.
export const dynamicParams = false;
export const generateStaticParams = () =>
  conferences
    .filter(({ schedule }) => schedule)
    .map(({ event }) => ({ year: String(event.year) }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const year = Number((await params).year);
  return pageMetadata({
    title: `${settings.shortName} ${year} schedule`,
    absoluteTitle: true,
    description: `The full schedule for the OUSAC ${year} conference, with every session and speaker in Toronto time.`,
    path: scheduleRoute(year),
    year,
  });
}

export default async function SchedulePage({ params }: Props) {
  const conference = getConference(Number((await params).year));
  if (!conference?.schedule) notFound();
  const { event, schedule, speakers = [] } = conference;
  const { year } = event;

  return (
    <>
      <Hero
        short
        title={`OUSAC ${year} schedule`}
        lead={event.date && formatDate(event.date)}
      >
        All times are Toronto time.
      </Hero>

      <Section>
        <ScheduleList items={schedule} speakers={speakers} />
        <ul className="mt-8 flex flex-wrap gap-x-8 print:hidden">
          <li>
            <Link href={conferenceRoute(year)} className={textLinkClass}>
              OUSAC {year} conference
            </Link>
          </li>
          {conference.speakers && (
            <li>
              <Link href={speakersRoute(year)} className={textLinkClass}>
                {year} speakers
              </Link>
            </li>
          )}
        </ul>
      </Section>
    </>
  );
}
