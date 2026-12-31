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
  abstracts: {
    status: 'open',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSfhPbjiI0xIcbApxhtG0wZMycWrBw_m5oNnhyino84PY8uICg/viewform',
    deadline: '2027-02-12',
  },
  // Shown until the conference day. Change them when more is known, and the
  // cost when registration opens.
  cost: 'Not announced yet.',
  whoCanAttend:
    'Open to students, professionals and anyone else who is interested.',
  online: 'There will be an online option. Details to come.',
  abstractTerms:
    'Give a 10-minute, in-person talk on your sports analytics research, such as a past data competition entry or another project. There are two tracks: high school and undergraduate students, and graduate students and non-students. Send an abstract of up to 500 words. Slots are limited, and late submissions may not be considered. If you are selected, we will contact you by February 18. Outstanding presentations will be recognized at the conference.',
};
