import Button from '@/components/Button';
import Hero from '@/components/Hero';
import Section from '@/components/Section';
import SponsorList, { LOGOS_NOTE } from '@/components/SponsorList';
import { latestSponsors, settings } from '@/lib/content';
import type { Sponsor } from '@/lib/content/schema';
import { mailto } from '@/lib/mailto';
import { pageMetadata } from '@/lib/metadata';
import { routes } from '@/lib/routes';
import { listInWords, withFullStop } from '@/lib/words';

// The page lists the sponsors of the newest year that has any, whichever
// year that is, so the description names no year and says "now" nowhere.
export const metadata = pageMetadata({
  title: 'Sponsor the conference',
  description:
    latestSponsors.sponsors.length > 0
      ? 'Sponsor the OUSAC conference: read the sponsorship package, email the organizers about partnering and see which organizations have sponsored it.'
      : 'Sponsor the OUSAC conference: read the sponsorship package and email the organizers about partnering.',
  path: routes.sponsor,
});

// Largest first. A tier with no sponsors is left out.
const TIERS: Sponsor['tier'][] = [
  'Platinum',
  'Gold',
  'Silver',
  'Bronze',
  'In-Kind',
];

const emailLink = mailto(settings.email, settings.emailSubjects.sponsor);

// The package link is `sponsorPackageUrl` in content/settings.ts. This page
// promises nothing the package does not: keep audience numbers and benefits
// out of it unless they are in the package.
export default function SponsorPage() {
  const { year, sponsors } = latestSponsors;
  const tiers = TIERS.map((tier) => ({
    tier,
    sponsors: sponsors.filter((sponsor) => sponsor.tier === tier),
  })).filter((group) => group.sponsors.length > 0);
  // Written out as well as shown as logos, for readers that skip pictures.
  const names = tiers.flatMap((group) =>
    group.sponsors.map(({ name }) => name)
  );

  return (
    <>
      <Hero
        short
        title="Sponsor OUSAC"
        actions={
          <>
            <Button href={settings.sponsorPackageUrl} variant="gold">
              Read the sponsorship package
            </Button>
            <Button href={emailLink} variant="outline">
              Email us
            </Button>
          </>
        }
      >
        Connect with the top analytics talent from Ontario’s leading
        universities.
      </Hero>

      <Section title="Interested in partnering with us?">
        <p className="max-w-[38.75rem]">
          The sponsorship package has the details. To talk about partnering,
          email us at{' '}
          <a href={emailLink} className="font-bold wrap-anywhere">
            {settings.email}
          </a>
          .
        </p>
      </Section>

      {tiers.length > 0 && (
        <Section id="sponsors" tone="pale" title={`${year} sponsors`}>
          <p className="-mt-4 max-w-[38.75rem]">
            {withFullStop(
              `Thank you to our ${year} sponsors: ${listInWords(names)}`
            )}{' '}
            {LOGOS_NOTE}
          </p>
          {tiers.map((group) => (
            <div key={group.tier} className="mt-9">
              <h3 className="mb-4">{group.tier}</h3>
              <SponsorList sponsors={group.sponsors} />
            </div>
          ))}
        </Section>
      )}
    </>
  );
}
