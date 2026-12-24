import type { ConferenceEvent } from '@/lib/content/schema';

// The basics for this year. Every year needs this file.
// Lines that start with // are switched off. Remove the // to use one.
export const event: ConferenceEvent = {
  // Must match the folder name.
  year: 2099,

  // The day in Toronto, written YYYY-MM-DD. Leave it off until the date is
  // announced: the site then says the date is not announced yet.
  // date: '2099-03-20',

  // Delete this line if the city is not known yet.
  city: 'Toronto',

  // One or two plain sentences about this year's conference.
  summary:
    'Students present sports analytics research, hear from people working in the industry and meet them.',

  // Leave the venue off until it is booked. `room` can be added later.
  // `mapEmbedUrl` is the map on the page. Write the building, street and city
  // in this address, with + for each space:
  //   https://www.google.com/maps?q=Building+name,+1+Street+name,+City&output=embed
  // Open it without &output=embed to check that the pin is in the right place.
  // venue: {
  //   name: '...',
  //   room: '...',
  //   streetAddress: '...',
  //   postalCode: '...',
  //   mapUrl: 'https://...',
  //   mapEmbedUrl: 'https://...',
  //   directions: [{ label: 'Subway', text: '...' }],
  // },

  // `status` is 'not-open', 'open' or 'closed'. 'open' needs a link:
  //   registration: { status: 'open', url: 'https://...', deadline: '2099-03-10' },
  // The site does not close by itself after the deadline. Change the status
  // to 'closed' yourself.
  registration: { status: 'not-open' },
  abstracts: { status: 'not-open' },
  // What a ticket costs, who can attend, and whether people can join online.
  // Leave each one off until it is decided: the page then says nothing about
  // it. Update the cost when registration opens.
  // cost: '...',
  // whoCanAttend: '...',
  // online: '...',
  // Until this year's terms are written here, the page shows the last ones,
  // labelled with their year. Remove the // and write what is true this year:
  // abstractTerms: 'What to send in, and what selected students get.',

  // Only if this year has a data challenge.
  // dataChallenge: { title: '...', text: '...' },
};
