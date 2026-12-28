import type { Sponsor } from '@/lib/content/schema';

// `darkBackground: true` puts a white or very light logo on a dark tile.
export const sponsors: Sponsor[] = [
  {
    id: 'sp1',
    name: 'SMT',
    tier: 'Platinum',
    logo: '/img/sponsors/smt_logo.webp',
    url: 'https://smt.com/',
    darkBackground: true,
  },
  {
    id: 'sp2',
    name: 'CANSSI',
    tier: 'Platinum',
    logo: '/img/sponsors/canssi_logo.webp',
    url: 'https://canssi.ca/',
  },
  {
    id: 'sp3',
    name: 'Tanenbaum Institute for Science in Sport',
    tier: 'Gold',
    logo: '/img/sponsors/tiss_logo.webp',
    url: 'https://tiss.ca/',
  },
  {
    id: 'sp4',
    name: 'MLSE',
    tier: 'In-Kind',
    logo: '/img/sponsors/mlse_logo.webp',
    url: 'https://www.mlse.com/',
  },
  {
    id: 'sp5',
    name: 'Toronto Blue Jays',
    tier: 'In-Kind',
    logo: '/img/sponsors/toronto_bluejays_logo.webp',
    url: 'https://www.mlb.com/bluejays',
  },
];
