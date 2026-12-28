import type { Archive } from '@/lib/content/schema';

// Not needed until after the conference.
export const archive: Archive = {
  // One { ... } block per photo. Replace the example, or write `photos: [],`
  // if there are none yet. Add the photos first: see "Add photos and
  // recordings after the conference" in DEVELOPMENT.md.
  // `alt` says what is in the photo, for people who cannot see it. Write what
  // is visible, do not name people, and make every one different.
  photos: [
    {
      src: '/img/archive/2099/photo1.webp',
      alt: 'A presenter speaks at the lectern under a slide showing a hockey rink.',
    },
  ],

  // Remove the // from each link you have.
  // programUrl: 'https://drive.google.com/file/d/.../view',
  // brochureUrl: 'https://drive.google.com/file/d/.../view',
  // A shared folder with every photo:
  // photosUrl: 'https://drive.google.com/drive/folders/...',
  // Only the part after `list=` in the YouTube playlist link:
  // youtubePlaylistId: 'PL...',
};
