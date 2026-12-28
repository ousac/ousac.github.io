// A photo from a year's archive.ts used on another page: shown while the
// file lists it, and quietly left out when someone takes it away.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import ArchivePhoto from '@/components/ArchivePhoto';

vi.mock('@/lib/content', () => ({
  conferences: [
    { event: { year: 2027 } },
    {
      event: { year: 2026 },
      archive: {
        photos: [{ src: '/img/archive/a.webp', alt: 'A full hall.' }],
      },
    },
  ],
}));
vi.mock('@/lib/image-size', () => ({
  imageSize: async () => ({ width: 1600, height: 1067 }),
}));

describe('ArchivePhoto', () => {
  it('shows the photo with the description from archive.ts', async () => {
    const html = renderToStaticMarkup(
      await ArchivePhoto({ src: '/img/archive/a.webp' })
    );

    expect(html).toContain('alt="A full hall."');
    expect(html).toContain('width="1600"');
  });

  it('shows nothing when no year lists the photo any more', async () => {
    expect(await ArchivePhoto({ src: '/img/archive/gone.webp' })).toBeNull();
  });
});
