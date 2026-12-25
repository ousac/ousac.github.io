import type { Archive } from '@/lib/content/schema';

// What is kept after the conference.
// Each `alt` says what is in the photo for people who cannot see it: write
// what is visible, do not name people, and make every one different.
// (photo8.jpg is not listed: it is the same picture as photo15.jpg.)
export const archive: Archive = {
  photos: [
    {
      src: '/img/archive/2025/photo1.webp',
      alt: 'A speaker in a blazer and an organizer in a black hoodie hold up a matching hoodie at the front of the lecture hall.',
    },
    {
      src: '/img/archive/2025/photo2.webp',
      alt: 'Two organizers at the lectern under a slide thanking the sponsors and supporters.',
    },
    {
      src: '/img/archive/2025/photo3.webp',
      alt: 'Two students listen from their seats, with water bottles and snacks on the desk in front of them.',
    },
    {
      src: '/img/archive/2025/photo4.webp',
      alt: 'A presenter in a white knit sweater speaks into a clip-on microphone at the lectern.',
    },
    {
      src: '/img/archive/2025/photo5.webp',
      alt: 'A presenter in a black hoodie reads from a monitor at the lectern.',
    },
    {
      src: '/img/archive/2025/photo6.webp',
      alt: 'A presenter smiles at the lectern under a slide titled "Predicting the Puck with Pythagoras".',
    },
    {
      src: '/img/archive/2025/photo7.webp',
      alt: 'A presenter speaks into a handheld microphone while a co-presenter looks at a laptop.',
    },
    {
      src: '/img/archive/2025/photo9.webp',
      alt: 'An organizer speaks at the lectern under a slide showing the logos of the five member clubs.',
    },
    {
      src: '/img/archive/2025/photo10.webp',
      alt: 'A keynote speaker gestures beside the lectern under a Chicago Blackhawks slide reading "OUSAC Conference Keynote".',
    },
    {
      src: '/img/archive/2025/photo11.webp',
      alt: 'A speaker and an organizer smile and hold up a black hoodie at the front of the room.',
    },
    {
      src: '/img/archive/2025/photo12.webp',
      alt: 'Attendees fill the rows of the lecture hall, some watching the talk and others looking at their phones.',
    },
    {
      src: '/img/archive/2025/photo13.webp',
      alt: 'Printed 2025 OUSAC Conference programs fanned out on a table, dated March 1st, 2025.',
    },
    {
      src: '/img/archive/2025/photo14.webp',
      alt: 'The back of a printed program reading "Thanks for coming!" above the names and logos of the five member clubs.',
    },
    {
      src: '/img/archive/2025/photo15.webp',
      alt: 'Two presenters stand at the front of the lecture hall under a slide asking "What is Bouldering?", seen from the back rows.',
    },
  ],

  programUrl:
    'https://drive.google.com/file/d/1Ly_fY27VlvTwNQ9AoSI0MTQBW80NR_XY/view',
  brochureUrl:
    'https://drive.google.com/file/d/1pNafDUeILhEvajes3jKV0u-LwZgvrccy/view',
  // The Google Drive folder with every photo.
  photosUrl:
    'https://drive.google.com/drive/folders/1Fz6VaCbCTwlmvQ1-z1WBb_PgUquonMXJ',
  // The part after `list=` in the YouTube playlist link.
  youtubePlaylistId: 'PLr2OzjhD5fn9326cg0H1pAgdoJLy-NE3a',
};
