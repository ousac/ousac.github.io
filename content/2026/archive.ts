import type { Archive } from '@/lib/content/schema';

// What is kept after the conference.
// Each `alt` says what is in the photo for people who cannot see it: write
// what is visible, do not name people, and make every one different.
export const archive: Archive = {
  photos: [
    {
      src: '/img/archive/2026/DSC05480.webp',
      alt: 'A speaker in a blue Blue Jays jacket and an organizer hold up a black pullover with a round crest.',
    },
    {
      src: '/img/archive/2026/DSC05624.webp',
      alt: 'Attendees with laptops sit in the tiered rows of the lecture hall, watching a talk.',
    },
    {
      src: '/img/archive/2026/DSC05661.webp',
      alt: 'Four men wearing lanyards stand in a row, each holding up a black pullover with a round crest.',
    },
    {
      src: '/img/archive/2026/DSC05726.webp',
      alt: 'A presenter in glasses speaks at the lectern under a slide listing a competition host and prizes.',
    },
    {
      src: '/img/archive/2026/DSC05762.webp',
      alt: 'A presenter raises one hand while speaking into the lectern microphone.',
    },
    {
      src: '/img/archive/2026/DSC05841.webp',
      alt: 'A presenter in a grey blazer speaks at the lectern under a slide showing a hockey game.',
    },
    {
      src: '/img/archive/2026/DSC06409.webp',
      alt: 'Five people wearing conference name badges smile together, two of them giving a thumbs up.',
    },
  ],

  programUrl:
    'https://drive.google.com/file/d/1qTXGULo807p1G7UyVdID3GlTKN4ptP8M/view',
  brochureUrl:
    'https://drive.google.com/file/d/1YepYSdyJ5KF_zNPc-G9xoHswGdaTDH8r/view',
  // The Google Drive folder with every photo.
  photosUrl:
    'https://drive.google.com/drive/folders/14TsD0Z88076bDJwdS5W4HTXPTLaEZTTk',
  // The part after `list=` in the YouTube playlist link.
  youtubePlaylistId: 'PLr2OzjhD5fn-m8Wwl0UBv7b66qLxM5c7k',
};
