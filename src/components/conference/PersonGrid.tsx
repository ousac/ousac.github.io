import PersonCard from '@/components/PersonCard';
import type { Speaker } from '@/lib/content/schema';

type PersonGridProps = {
  speakers: Speaker[];
  /** Adds each bio, and gives every card more room for it. */
  showBio?: boolean;
  /** True when the grid is at the top of the page: its first photo loads at once. */
  isFirst?: boolean;
};

// Column widths are in rem, so they grow with the visitor's text size: at
// 200% text a phone shows one person per row and no name is split mid-word.
const columns = {
  // Two per row on phones, more on wider screens.
  short:
    'grid-cols-[repeat(auto-fill,minmax(min(100%,7.5rem),1fr))] gap-x-4 gap-y-7 sm:grid-cols-[repeat(auto-fill,minmax(min(100%,11rem),1fr))] sm:gap-x-6 sm:gap-y-8',
  // One per row on phones, so a bio has a readable line length.
  withBio:
    'grid-cols-[repeat(auto-fill,minmax(min(100%,17.5rem),1fr))] gap-x-8 gap-y-10',
};

/** A grid of speakers. Photos stay small: some of the files are small too. */
export default function PersonGrid({
  speakers,
  showBio = false,
  isFirst = false,
}: PersonGridProps) {
  return (
    <ul className={`grid ${showBio ? columns.withBio : columns.short}`}>
      {speakers.map((speaker, index) => (
        <li key={speaker.id}>
          <PersonCard
            speaker={speaker}
            showBio={showBio}
            eagerPhoto={isFirst && index === 0}
          />
        </li>
      ))}
    </ul>
  );
}
