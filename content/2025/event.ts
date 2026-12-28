import type { ConferenceEvent } from '@/lib/content/schema';

// The first conference. Only the archive was kept for this year.
export const event: ConferenceEvent = {
  year: 2025,
  date: '2025-03-01',
  city: 'Toronto',
  summary:
    'The first OUSAC conference, with keynote speakers and student project presentations.',

  venue: {
    name: 'Bahen Centre for Information Technology, University of Toronto',
    room: 'BA 1160',
    streetAddress: '40 St. George St',
    postalCode: 'M5S 2E4',
    mapUrl:
      'https://www.google.com/maps/search/?api=1&query=Bahen+Centre+for+Information+Technology%2C+40+St.+George+St%2C+Toronto',
    mapEmbedUrl:
      'https://www.google.com/maps?q=Bahen+Centre+for+Information+Technology,+40+St.+George+St,+Toronto&output=embed',
    directions: [
      { label: 'Line 1', text: "Queen's Park Station (10 min walk)" },
      { label: 'Line 2', text: 'St. George Station (8 min walk)' },
      { label: 'Streetcar', text: '510 Spadina / 506 College' },
      {
        label: 'Parking',
        text: 'Limited street parking available. Green P Lot 58, 203 College Street (Underground).',
      },
    ],
  },

  registration: { status: 'closed' },
  abstracts: { status: 'closed' },
};
