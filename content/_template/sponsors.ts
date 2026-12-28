import type { Sponsor } from '@/lib/content/schema';

// Not needed until this year has a sponsor.
// One { ... } block per sponsor. Replace the example.
export const sponsors: Sponsor[] = [
  {
    // A short code, different for each sponsor.
    id: 'sp1',
    name: 'Sponsor name',
    // 'Platinum', 'Gold', 'Silver', 'Bronze' or 'In-Kind'
    tier: 'Gold',
    // Add the logo first: see "Add sponsors" in DEVELOPMENT.md.
    logo: '/img/sponsors/sponsor_name.webp',
    url: 'https://example.com/',
    // For a white or very light logo, remove the // to put it on a dark tile.
    // darkBackground: true,
  },
];
