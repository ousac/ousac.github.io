import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { textLinkClass } from '@/components/Button';
import PersonGrid from '@/components/conference/PersonGrid';
import Hero from '@/components/Hero';
import Section from '@/components/Section';
import { conferences, getConference, settings } from '@/lib/content';
import { formatDate } from '@/lib/dates';
import { pageMetadata } from '@/lib/metadata';
import { conferenceRoute, scheduleRoute, speakersRoute } from '@/lib/routes';

type Props = { params: Promise<{ year: string }> };

// Only years with a speakers.ts get this page.
export const dynamicParams = false;
export const generateStaticParams = () =>
  conferences
    .filter(({ speakers }) => speakers)
    .map(({ event }) => ({ year: String(event.year) }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const year = Number((await params).year);
  return pageMetadata({
    title: `${settings.shortName} ${year} speakers`,
    absoluteTitle: true,
    description: `The speakers at the OUSAC ${year} conference, with their roles, organizations and bios.`,
    path: speakersRoute(year),
    year,
  });
}

// The order of the page. A group with nobody in it is left out.
const groups = [
  { category: 'keynote', title: 'Keynotes' },
  { category: 'panel', title: 'Panel' },
  { category: 'student', title: 'Student presenters' },
] as const;

export default async function SpeakersPage({ params }: Props) {
  const conference = getConference(Number((await params).year));
  if (!conference?.speakers) notFound();
  const { event, speakers } = conference;
  const { year } = event;

  const filled = groups
    .map((group) => ({
      ...group,
      people: speakers.filter(({ category }) => category === group.category),
    }))
    .filter(({ people }) => people.length > 0);

  return (
    <>
      <Hero
        short
        title={`OUSAC ${year} speakers`}
        lead={event.date && formatDate(event.date)}
      />

      {filled.map(({ title, people }, index) => (
        <Section key={title} title={title} tone={index % 2 ? 'pale' : 'white'}>
          <PersonGrid speakers={people} showBio isFirst={index === 0} />
        </Section>
      ))}

      <Section tone={filled.length % 2 ? 'pale' : 'white'}>
        <ul className="flex flex-wrap gap-x-8">
          <li>
            <Link href={conferenceRoute(year)} className={textLinkClass}>
              OUSAC {year} conference
            </Link>
          </li>
          {conference.schedule && (
            <li>
              <Link href={scheduleRoute(year)} className={textLinkClass}>
                {year} schedule
              </Link>
            </li>
          )}
        </ul>
      </Section>
    </>
  );
}
