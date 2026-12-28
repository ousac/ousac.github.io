import Image from 'next/image';

import type { Speaker } from '@/lib/content/schema';

import { textLinkClass } from './Button';
import SiteLink from './SiteLink';

type PersonCardProps = {
  speaker: Speaker;
  showBio?: boolean;
  /** Load the photo at once. Only for one that is on screen from the start. */
  eagerPhoto?: boolean;
};

/** One speaker: photo, name, role and organization, then LinkedIn and bio if they exist. */
export default function PersonCard({
  speaker,
  showBio = false,
  eagerPhoto = false,
}: PersonCardProps) {
  const name = `${speaker.firstName} ${speaker.lastName}`;

  return (
    <div className="wrap-anywhere">
      <Image
        src={speaker.image}
        alt={name}
        width={160}
        height={187}
        loading={eagerPhoto ? 'eager' : 'lazy'}
        className="bg-ink/10 aspect-[6/7] w-full max-w-40 object-cover"
      />
      <h3 className="text-name mt-3.5 font-extrabold">{name}</h3>
      <p className="mt-0.5">
        {speaker.role}, {speaker.organization}
      </p>
      {speaker.linkedin && (
        <p>
          <SiteLink href={speaker.linkedin} className={textLinkClass}>
            LinkedIn<span className="sr-only">, {name}</span>
          </SiteLink>
        </p>
      )}
      {showBio && speaker.bio && (
        <p className={speaker.linkedin ? undefined : 'mt-3'}>{speaker.bio}</p>
      )}
    </div>
  );
}
