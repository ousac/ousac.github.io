import Image from 'next/image';

import { conferences } from '@/lib/content';
import { imageSize } from '@/lib/image-size';

/**
 * One of our conference photos beside a text, with the description written in
 * its year's archive.ts. A photo that no archive.ts lists any more is left
 * out, so the text then takes the whole width.
 */
export default async function ArchivePhoto({
  src,
}: {
  /** As written in archive.ts: /img/archive/2026/name.webp */
  src: string;
}) {
  const photo = conferences
    .flatMap(({ archive }) => archive?.photos ?? [])
    .find((entry) => entry.src === src);
  if (!photo) return null;
  const { width, height } = await imageSize(photo.src);

  return (
    <Image
      src={photo.src}
      alt={photo.alt}
      width={width}
      height={height}
      className="bg-ink/10 aspect-3/2 w-full min-w-0 flex-[1_1_21.25rem] object-cover"
    />
  );
}
