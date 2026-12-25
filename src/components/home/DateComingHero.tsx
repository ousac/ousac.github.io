import Button from '@/components/Button';
import Hero from '@/components/Hero';

type DateComingHeroProps = {
  year: number;
  /** Where the date will be announced. */
  newsUrl: string;
};

/** Leads the homepage while this year's date has not been announced. */
export default function DateComingHero({ year, newsUrl }: DateComingHeroProps) {
  return (
    <Hero
      fillsPhoneScreen
      title={`OUSAC ${year} is coming`}
      actions={
        <Button href={newsUrl} variant="gold">
          Follow for news
        </Button>
      }
    >
      The date has not been announced yet.
    </Hero>
  );
}
