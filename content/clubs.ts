import type { Club } from '@/lib/content/schema';

// The member clubs, in the order the site shows them. To add one, see
// "Add a club" in DEVELOPMENT.md. Each `id` must be different.
const clubs: Club[] = [
  {
    id: 'm1',
    name: 'UTSPAN',
    fullName: 'University of Toronto Sports Analytics Student Group',
    university: 'University of Toronto',
    logo: '/img/clubs/utspan_logo.webp',
    url: 'https://linktr.ee/utspan',
  },
  {
    id: 'm2',
    name: 'UWAGGS',
    fullName: 'University of Waterloo Analytics Group for Games and Sports',
    university: 'University of Waterloo',
    logo: '/img/clubs/uwaggs_logo.webp',
    url: 'https://linktr.ee/uwaggs',
  },
  {
    id: 'm3',
    name: 'QSAO',
    fullName: "Queen's Sports Analytics Organization",
    university: "Queen's University",
    logo: '/img/clubs/qsao_logo.webp',
    url: 'https://linktr.ee/qsaoqueens2023',
  },
  {
    id: 'm4',
    name: 'WSAC',
    fullName: 'Western Sports Analytics Club',
    university: 'Western University',
    logo: '/img/clubs/western_logo.webp',
    url: 'https://linktr.ee/wsac',
  },
  {
    id: 'm5',
    name: 'YSAC',
    fullName: 'York Sports Analytics Club',
    university: 'York University',
    logo: '/img/clubs/ysac_logo.webp',
    url: 'https://linktr.ee/yorkusac',
  },
];

export default clubs;
