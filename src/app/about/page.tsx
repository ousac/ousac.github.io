import ArchivePhoto from '@/components/ArchivePhoto';
import Button from '@/components/Button';
import Hero from '@/components/Hero';
import Section from '@/components/Section';
import { clubs } from '@/lib/content';
import { pageMetadata } from '@/lib/metadata';
import { routes } from '@/lib/routes';
import { numberInWords } from '@/lib/words';

export const metadata = pageMetadata({
  title: 'About the sports analytics coalition',
  description:
    'OUSAC is a consortium of sports analytics clubs from Ontario universities, established in 2024. Read our vision and what the clubs work on together.',
  path: routes.about,
});

const objectives = [
  {
    title: 'Collaborative projects',
    text: 'Facilitate collaboration on projects and teams for hackathons and competitions.',
  },
  {
    title: 'Resource sharing',
    text: 'Share resources for tutorials and workshops to enhance our breadth of data science applications to sport.',
  },
  {
    title: 'Expert seminars',
    text: 'Attend seminars from respected members of the sports analytics community.',
  },
  {
    title: 'Research & conferences',
    text: 'Present research at and attend conferences.',
  },
];

// Photos from our own conferences. See ArchivePhoto.
const VISION_PHOTO = '/img/archive/2026/DSC06409.webp';
const OBJECTIVES_PHOTO = '/img/archive/2025/photo12.webp';

export default function AboutPage() {
  return (
    <>
      <Hero short title="The hub of Ontario sports analytics">
        Established in 2024, the Ontario Universities Sports Analytics Coalition
        (OUSAC) is a consortium of sports analytics clubs from post-secondary
        institutions across Ontario.
      </Hero>

      <Section>
        <div className="flex flex-wrap items-center gap-12">
          <div className="min-w-0 flex-[1_1_21.25rem]">
            <h2>Our vision</h2>
            <p className="mt-4.5 max-w-[31.25rem]">
              While we host a flagship conference annually, our commitment
              extends deep into supporting club-wide missions year-round.
            </p>
            <p className="mt-4.5 max-w-[31.25rem]">
              Organizing this conference is one of the ways that we can fulfill
              our objectives, under our vision to{' '}
              <strong>jointly grow the quantitative analysis</strong> and
              applications of analytics to sports in the province.
            </p>
          </div>
          <ArchivePhoto src={VISION_PHOTO} />
        </div>
      </Section>

      <Section tone="pale" title="Strategic objectives">
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-x-10 gap-y-8">
          {objectives.map((objective) => (
            <li key={objective.title}>
              <h3>{objective.title}</h3>
              <p className="mt-2">{objective.text}</p>
            </li>
          ))}
        </ul>
        <div className="mt-12 flex flex-wrap items-center gap-12">
          <ArchivePhoto src={OBJECTIVES_PHOTO} />
          {/* OUSAC does not run hackathons or competitions itself. */}
          <p className="min-w-0 flex-[1_1_21.25rem] text-lg">
            Member clubs and outside organizations run hackathons and
            competitions. OUSAC helps students find them, form teams and present
            their work.
          </p>
        </div>
      </Section>

      <Section
        tone="gold"
        title={`We’re a coalition of ${numberInWords(clubs.length)} university clubs`}
        action={
          <Button href={routes.clubs} variant="ink">
            Meet the {numberInWords(clubs.length)} clubs
          </Button>
        }
      >
        <p className="max-w-[37.5rem] text-lg">
          The conference is our biggest day. The rest of the year, our clubs
          learn and build together.
        </p>
      </Section>
    </>
  );
}
