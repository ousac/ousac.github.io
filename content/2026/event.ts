import type { ConferenceEvent } from '@/lib/content/schema';

// The basics for this year. Dates are Toronto dates, written YYYY-MM-DD.
export const event: ConferenceEvent = {
  year: 2026,
  date: '2026-03-14',
  city: 'Toronto',
  summary:
    'The second annual OUSAC conference, with three keynotes, an industry panel and student research presentations.',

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
  // How presenting worked. A later year without its own shows this, labelled
  // as 2026.
  abstractTerms:
    'Send a one-page abstract with your question, method and early results. Selected students give a 13-minute talk, take questions and attend free.',

  dataChallenge: {
    title: 'MLSE x UofTSPAN Data Challenge',
    text: 'The MLSE x UofTSPAN Data Challenge submission period has ended. Thank you to everyone who participated in analyzing our markerless motion capture data for basketball shot outcomes!',
  },
};
