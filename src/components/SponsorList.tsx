import Image from 'next/image';

import type { Sponsor } from '@/lib/content/schema';
import { imageSize, logoSize } from '@/lib/image-size';

import SiteLink from './SiteLink';

// Space around a logo on its dark tile, in pixels (p-3).
const TILE_PADDING = 12;

/** Goes in the text beside or above a list of logos. */
export const LOGOS_NOTE = 'Each logo opens their website in a new tab.';

/**
 * Sponsor logos on a white panel, each linking to the sponsor. Logos are
 * sized to look equally important whatever their shape. A sponsor with
 * `darkBackground: true` gets a dark tile, for white or very light logos.
 * The new-tab mark would look like part of a logo, so the text near the list
 * says it instead: see LOGOS_NOTE.
 */
export default async function SponsorList({
  sponsors,
}: {
  sponsors: Sponsor[];
}) {
  const logos = await Promise.all(
    sponsors.map(async (sponsor) => ({
      sponsor,
      size: logoSize(
        await imageSize(sponsor.logo),
        sponsor.darkBackground ? TILE_PADDING : 0
      ),
    }))
  );

  return (
    <ul className="tone-white flex flex-wrap items-center justify-center gap-x-5 gap-y-6 p-5 sm:gap-7 sm:p-7">
      {logos.map(({ sponsor, size }) => (
        <li key={sponsor.id}>
          <SiteLink
            href={sponsor.url}
            withoutMark
            className={`flex min-h-11 items-center ${
              // On paper too, or a white logo could not be seen.
              sponsor.darkBackground
                ? 'bg-ink print-color-adjust-exact rounded-sm p-3'
                : ''
            }`}
          >
            <Image
              src={sponsor.logo}
              alt={sponsor.name}
              width={size.width}
              height={size.height}
            />
          </SiteLink>
        </li>
      ))}
    </ul>
  );
}
