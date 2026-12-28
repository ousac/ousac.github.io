import type { Speaker } from '@/lib/content/schema';

// Not needed until you have a speaker to announce.
// One { ... } block per speaker. Replace the example.
export const speakers: Speaker[] = [
  {
    // A short code, different for each speaker. schedule.ts uses it.
    id: 's1',
    firstName: 'First',
    lastName: 'Last',
    role: 'Job title',
    organization: 'Team or company',
    // Add the photo first: see "Add a speaker" in DEVELOPMENT.md.
    image: '/img/speakers/first_last.webp',
    // 'keynote', 'panel' or 'student'
    category: 'keynote',
    // Remove the // to add these. They can be left off.
    // bio: 'A few sentences about the speaker.',
    // linkedin: 'https://www.linkedin.com/in/...',
  },
];
