import Button from '@/components/Button';
import Section from '@/components/Section';
import SponsorList, { LOGOS_NOTE } from '@/components/SponsorList';
import type { Sponsor } from '@/lib/content/schema';
import { routes } from '@/lib/routes';

type SponsorBandProps = {
  /** The year these sponsors backed. */
  year: number;
  sponsors: Sponsor[];
  /** The link to the sponsor page. Left out, there is no button. */
  buttonLabel?: string;
};

/** The purple band that thanks a year's sponsors. */
export default function SponsorBand({
  year,
  sponsors,
  buttonLabel,
}: SponsorBandProps) {
  return (
    <Section
      tone="purple"
      title={`${year} sponsors`}
      action={
        <div className="flex-[1_1_27.5rem]">
          <SponsorList sponsors={sponsors} />
        </div>
      }
    >
      <p className="max-w-[26.25rem]">
        Thank you to our {year} sponsors. {LOGOS_NOTE}
      </p>
      {buttonLabel && (
        <p className="mt-6">
          <Button href={routes.sponsor} variant="gold">
            {buttonLabel}
          </Button>
        </p>
      )}
    </Section>
  );
}
