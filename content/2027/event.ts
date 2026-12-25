import type { ConferenceEvent } from '@/lib/content/schema';

// The basics for this year. Dates are Toronto dates, written YYYY-MM-DD.
export const event: ConferenceEvent = {
  year: 2027,
  date: '2027-03-20',
  city: 'Toronto',
  summary:
    'Students present sports analytics research, hear from people working in the industry and meet them.',

  // Add `room: '...'` once the room is booked.
  venue: {
    name: 'Bahen Centre for Information Technology, University of Toronto',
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

  // When these open, set status to 'open' and add the form link:
  //   registration: { status: 'open', url: 'https://...', deadline: '2027-03-10' },
  // The site does not close by itself after the deadline. Change the status
  // to 'closed' yourself.
  registration: { status: 'not-open' },
  abstracts: { status: 'not-open' },
  // Shown until the conference day. Change them when more is known, and the
  // cost when registration opens.
  cost: 'Not announced yet.',
  whoCanAttend:
    'Open to students, professionals and anyone else who is interested.',
  online: 'There will be an online option. Details to come.',
  // Until this year's terms are written here, the page shows the last ones,
  // labelled with their year. Remove the // and write what is true this year:
  // abstractTerms: 'What to send in, and what selected students get.',
};
