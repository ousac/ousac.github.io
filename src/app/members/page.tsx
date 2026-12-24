import Button from '@/components/Button';
import ClubList from '@/components/ClubList';
import Hero from '@/components/Hero';
import Section from '@/components/Section';
import { clubs, settings } from '@/lib/content';
import { mailto } from '@/lib/mailto';
import { pageMetadata } from '@/lib/metadata';
import { routes } from '@/lib/routes';

export const metadata = pageMetadata({
  title: 'Ontario university sports analytics clubs',
  description:
    'The university sports analytics clubs that make up OUSAC, with a link to each one, and how to bring your own club into the coalition.',
  path: routes.clubs,
});

const emailLink = mailto(settings.email, settings.emailSubjects.clubs);

// The clubs come from content/clubs.ts.
export default function ClubsPage() {
  return (
    <>
      <Hero short title="Built by students, for students">
        OUSAC is driven by a province-wide network of passionate analytics
        organizations. Meet the clubs shaping the future of sports data.
      </Hero>

      <Section tone="pale" title="Member clubs">
        <ClubList clubs={clubs} showFullNames />
      </Section>

      <Section title="Want your university represented?">
        <p className="-mt-4 max-w-[38.75rem] text-lg">
          We’re constantly expanding the coalition. Reach out to learn more
          about starting a chapter or onboarding your existing club. Email us at{' '}
          <a href={emailLink} className="font-bold wrap-anywhere">
            {settings.email}
          </a>
          .
        </p>
        <p className="mt-6">
          <Button href={emailLink}>Get involved</Button>
        </p>
      </Section>
    </>
  );
}
