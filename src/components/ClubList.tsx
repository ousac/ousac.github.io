import Image from 'next/image';

import type { Club } from '@/lib/content/schema';

import SiteLink, { NewTabMark } from './SiteLink';

/**
 * The member clubs. Each card is one link to the club: logo, short name and
 * university. As many fit in a row as the screen has room for: two on a
 * small phone, three on a wide one, and one when the visitor's text is very
 * large (the column width is in rem, so it grows with the text).
 */
export default function ClubList({
  clubs,
  showFullNames = false,
}: {
  clubs: Club[];
  /** Adds each club's full name under its short one, as on the Clubs page. */
  showFullNames?: boolean;
}) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,7.5rem),1fr))] gap-x-4 gap-y-7 md:grid-cols-[repeat(auto-fill,minmax(12.5rem,1fr))] md:gap-x-6">
      {clubs.map((club) => (
        <li key={club.id}>
          <SiteLink
            href={club.url}
            withoutMark
            className="group block wrap-anywhere no-underline"
          >
            {/* Every logo fits the same box, so wide and square ones line up. */}
            <Image
              src={club.logo}
              alt=""
              width={124}
              height={96}
              className="h-24 w-31 max-w-full object-contain object-left"
            />
            {/* Only the name is underlined, so it still reads as the link. */}
            <h3 className="mt-3 text-xl font-bold underline decoration-[0.08em] underline-offset-[0.18em] group-hover:decoration-[0.16em]">
              {club.name}
              <NewTabMark />
            </h3>
            {showFullNames && <p className="text-ink mt-1">{club.fullName}</p>}
            <p className="text-ink mt-0.5 text-sm">{club.university}</p>
          </SiteLink>
        </li>
      ))}
    </ul>
  );
}
