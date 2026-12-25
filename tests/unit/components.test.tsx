// What the shared components write into the page, checked without a browser.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import ErrorPage from '@/app/error';
import ClubList from '@/components/ClubList';
import VenueSection from '@/components/conference/VenueSection';
import PersonCard from '@/components/PersonCard';
import ScheduleList from '@/components/ScheduleList';
import Section from '@/components/Section';
import SiteLink from '@/components/SiteLink';
import SponsorList from '@/components/SponsorList';
import StatusList from '@/components/StatusList';
import type {
  ConferenceEvent,
  ScheduleItem,
  Speaker,
} from '@/lib/content/schema';

import { newTab } from '../new-tab';
import { textOf } from './fixtures';

// Sponsors' logo files come and go with content/, so none is read here.
vi.mock('@/lib/image-size', async (importActual) => ({
  ...(await importActual<typeof import('@/lib/image-size')>()),
  imageSize: async (publicPath: string) => {
    const height = publicPath.includes('wide') ? 60 : 480;
    return { width: 480, height, content: { width: 480, height } };
  },
}));

const speaker: Speaker = {
  id: 's1',
  firstName: 'Ada',
  lastName: 'Okafor',
  role: 'Data Scientist',
  organization: 'Toronto FC',
  bio: 'Ada studies passing networks.',
  image: '/img/speakers/ada_okafor.webp',
  category: 'keynote',
  linkedin: 'https://www.linkedin.com/in/ada/',
};

describe('PersonCard', () => {
  it('shows name, role and organization, with LinkedIn named for the person', () => {
    const html = renderToStaticMarkup(<PersonCard speaker={speaker} />);
    expect(html).toContain('<h3');
    expect(html).toContain('Ada Okafor</h3>');
    expect(html).toContain('Data Scientist, Toronto FC');
    expect(html).toContain('href="https://www.linkedin.com/in/ada/"');
    expect(textOf(<PersonCard speaker={speaker} />)).toContain(
      'LinkedIn , Ada Okafor'
    );
  });

  it('leaves out the link when there is no LinkedIn', () => {
    const html = renderToStaticMarkup(
      <PersonCard speaker={{ ...speaker, linkedin: undefined }} />
    );
    expect(html).not.toContain('<a');
    expect(html).not.toContain('LinkedIn');
  });

  it('shows the bio only when asked, and copes without one', () => {
    expect(textOf(<PersonCard speaker={speaker} />)).not.toContain('passing');
    expect(textOf(<PersonCard speaker={speaker} showBio />)).toContain(
      'Ada studies passing networks.'
    );
    const noBio = renderToStaticMarkup(
      <PersonCard speaker={{ ...speaker, bio: undefined }} showBio />
    );
    expect(noBio).not.toContain('<p></p>');
    expect(noBio).not.toContain('undefined');
  });

  it('loads the photo later unless it is the first thing on the page', () => {
    expect(renderToStaticMarkup(<PersonCard speaker={speaker} />)).toContain(
      'loading="lazy"'
    );
    expect(
      renderToStaticMarkup(<PersonCard speaker={speaker} eagerPhoto />)
    ).toContain('loading="eager"');
  });
});

const event: ConferenceEvent = {
  year: 2027,
  date: '2027-03-20',
  city: 'Toronto',
  summary: 'A summary.',
  registration: { status: 'not-open' },
  abstracts: { status: 'not-open' },
};

describe('VenueSection', () => {
  const venue = {
    name: 'Bahen Centre',
    streetAddress: '40 St. George St',
    postalCode: 'M5S 2E4',
    mapUrl: 'https://example.org/map',
    directions: [],
  };

  it('is left out for a year with no venue', () => {
    expect(renderToStaticMarkup(<VenueSection event={event} />)).toBe('');
  });

  it('gives the address without a city when the city is not known', () => {
    const text = textOf(
      <VenueSection event={{ ...event, city: undefined, venue }} />
    );

    expect(text).toContain('Bahen Centre 40 St. George St, M5S 2E4');
  });

  it('says a missing room is not announced only before the conference', () => {
    const past = textOf(<VenueSection event={{ ...event, venue }} />);
    const coming = textOf(
      <VenueSection event={{ ...event, venue }} roomPending />
    );

    expect(past).not.toMatch(/room|not announced/i);
    expect(coming).toContain('The room is not announced yet.');
  });
});

describe('StatusList', () => {
  it('says what is not announced yet', () => {
    const text = textOf(<StatusList event={event} hasSchedule={false} />);
    expect(text).toContain(
      'Registration Not open yet. News goes out on Instagram first.'
    );
    expect(text).toContain('Abstracts Not open yet.');
    expect(text).toContain('Venue Toronto. The building will be announced.');
    expect(text).toContain('Program Published closer to the day.');
  });

  it('says the cost, who can attend and how to join online only when the year does', () => {
    const labels = /Cost|Who can attend|Online/;
    expect(
      textOf(<StatusList event={event} hasSchedule={false} />)
    ).not.toMatch(labels);

    const known = {
      ...event,
      cost: 'Not announced yet.',
      whoCanAttend: 'Open to everyone.',
      online: 'Details to come.',
    };
    const text = textOf(<StatusList event={known} hasSchedule={false} />);
    expect(text).toContain('Cost Not announced yet.');
    expect(text).toContain('Who can attend Open to everyone.');
    expect(text).toContain('Online Details to come.');

    // These would be out of date on the day.
    expect(
      renderToStaticMarkup(
        <StatusList event={known} hasSchedule={false} onTheDay />
      )
    ).toBe('');
  });

  it('copes with no venue and no city', () => {
    const text = textOf(
      <StatusList event={{ ...event, city: undefined }} hasSchedule={false} />
    );
    expect(text).toContain('Venue Not announced yet.');
  });

  it('shows the venue with its room when they are known', () => {
    const venue = {
      name: 'Bahen Centre',
      streetAddress: '40 St. George St',
      postalCode: 'M5S 2E4',
      mapUrl: 'https://example.com/map',
      directions: [],
    };
    expect(
      textOf(<StatusList event={{ ...event, venue }} hasSchedule={false} />)
    ).toContain('Venue Bahen Centre, 40 St. George St, Toronto');
    expect(
      textOf(
        <StatusList
          event={{ ...event, venue: { ...venue, room: 'Room 1160' } }}
          hasSchedule={false}
        />
      )
    ).toContain('Bahen Centre, Room 1160, 40 St. George St, Toronto');
  });

  it('on the day, leaves out everything that was only true before it', () => {
    // Content nobody has edited since the autumn.
    expect(
      renderToStaticMarkup(
        <StatusList event={event} hasSchedule={false} onTheDay />
      )
    ).toBe('');

    const venue = {
      name: 'Bahen Centre',
      streetAddress: '40 St. George St',
      postalCode: 'M5S 2E4',
      mapUrl: 'https://example.com/map',
      directions: [],
    };
    const text = textOf(
      <StatusList
        event={{
          ...event,
          venue,
          registration: { status: 'open', url: 'https://example.com/r' },
          abstracts: { status: 'closed' },
        }}
        hasSchedule
        onTheDay
      />
    );
    expect(text).toContain('Registration Open. Register');
    expect(text).toContain('Abstracts Closed.');
    expect(text).toContain('Program See the schedule');
    expect(text).not.toMatch(/not open yet|closer to the day|announced|Venue/i);
  });

  it.each([
    { deadline: '2027-03-19', isShown: false },
    { deadline: '2027-03-20', isShown: true },
    { deadline: undefined, isShown: true },
  ])(
    'on the day, invites to register only if the deadline ($deadline) has not passed',
    ({ deadline, isShown }) => {
      const form = { status: 'open' as const, url: 'https://example.com/r' };
      const text = textOf(
        <StatusList
          event={{ ...event, registration: { ...form, deadline } }}
          hasSchedule
          onTheDay
        />
      );
      expect(text.includes('Registration Open.')).toBe(isShown);
    }
  );

  it('never invites abstracts on the day', () => {
    const form = { status: 'open' as const, url: 'https://example.com/a' };
    for (const deadline of [undefined, '2027-02-10', '2027-03-20']) {
      const text = textOf(
        <StatusList
          event={{ ...event, abstracts: { ...form, deadline } }}
          hasSchedule
          onTheDay
        />
      );
      expect(text).not.toContain('Abstracts');
    }
  });

  it('links to the forms when they open, with the deadline in Toronto time', () => {
    const open = (
      <StatusList
        event={{
          ...event,
          registration: {
            status: 'open',
            url: 'https://example.com/register',
            deadline: '2027-03-10',
          },
          abstracts: { status: 'open', url: 'https://example.com/abstracts' },
        }}
        hasSchedule
      />
    );
    const html = renderToStaticMarkup(open);
    expect(html).toContain('href="https://example.com/register"');
    expect(html).toContain('href="https://example.com/abstracts"');
    // The built site adds the last slash (see tests/e2e and routes.test.ts).
    expect(html).toMatch(/href="\/conference\/2027\/schedule\/?"/);
    expect(textOf(open)).toContain(
      `Abstracts Open. ${newTab('Submit an abstract')} .`
    );
    expect(textOf(open)).toContain(
      `Open. ${newTab('Register')} by Wednesday, March 10, 2027, Toronto time.`
    );
  });

  it('says when they have closed', () => {
    const text = textOf(
      <StatusList
        event={{
          ...event,
          registration: { status: 'closed' },
          abstracts: { status: 'closed', url: 'https://example.com/old' },
        }}
        hasSchedule={false}
      />
    );
    expect(text).toContain('Registration Closed.');
    expect(text).toContain('Abstracts Closed.');
  });
});

const items: ScheduleItem[] = [
  {
    id: 'a',
    start: '09:00',
    end: '09:50',
    title: 'Registration',
    description: 'Check-in and breakfast.',
    type: 'social',
    speakerIds: [],
  },
  {
    id: 'b',
    start: '10:00',
    title: 'Keynote 1',
    type: 'keynote',
    speakerIds: ['s1'],
  },
  {
    id: 'c',
    start: '10:45',
    title: 'Stretch Break',
    type: 'break',
    speakerIds: [],
  },
  {
    id: 'd',
    start: '11:00',
    title: 'Panel',
    description: 'Industry Panel Discussion.',
    type: 'panel',
    speakerIds: [],
  },
  {
    id: 'e',
    start: '16:30',
    title: 'Final Remarks',
    description: 'Final remarks.',
    type: 'remarks',
    speakerIds: [],
  },
];

describe('ScheduleList', () => {
  const full = <ScheduleList items={items} speakers={[speaker]} />;

  it('writes times, titles, descriptions and speakers as plain text', () => {
    const text = textOf(full);
    expect(text).toContain(
      '9:00 am to 9:50 am Registration Check-in and breakfast.'
    );
    expect(text).toContain(
      '10:00 am Keynote 1 Keynote: Ada Okafor (Toronto FC)'
    );
    expect(text).toContain('Panel Panel Industry Panel Discussion.');
  });

  it('needs no clicking: there is nothing to open', () => {
    const html = renderToStaticMarkup(full);
    expect(html).not.toContain('<details');
    expect(html).not.toContain('<summary');
    expect(html).not.toContain('<button');
  });

  it('names the kind of session only for keynotes, panels and talks', () => {
    const text = textOf(full);
    expect(text).not.toContain('Social');
    expect(text).not.toContain('Break Break');
    expect(text).not.toContain('Remarks Remarks');
    const talk = textOf(
      <ScheduleList
        items={[
          {
            ...items[2],
            title: 'Student Presentation 1',
            type: 'talk',
            speakerIds: ['s1'],
          },
        ]}
        speakers={[speaker]}
      />
    );
    expect(talk).toBe(
      '10:45 am Student Presentation 1 Talk: Ada Okafor (Toronto FC)'
    );
  });

  it('shows only start times and titles when compact', () => {
    const element = (
      <ScheduleList items={items.slice(0, 2)} speakers={[speaker]} compact />
    );
    expect(textOf(element)).toBe('9:00 am Registration 10:00 am Keynote 1');
  });
});

describe('SponsorList', () => {
  it('names each logo, links it and gives light logos a dark tile', async () => {
    const html = renderToStaticMarkup(
      await SponsorList({
        sponsors: [
          {
            id: 'sp1',
            name: 'SMT',
            tier: 'Platinum',
            logo: '/img/sponsors/square.webp',
            url: 'https://smt.com/',
            darkBackground: true,
          },
          {
            id: 'sp3',
            name: 'TISS',
            tier: 'Gold',
            logo: '/img/sponsors/wide.webp',
            url: 'https://tiss.ca/',
          },
        ],
      })
    );
    expect(html).toContain('alt="SMT"');
    expect(html).toContain('href="https://tiss.ca/"');
    expect(html.match(/bg-ink/g)).toHaveLength(1);
    // Real sizes are set, so the page does not jump when logos load.
    expect(html).toMatch(/alt="TISS"[^>]*width="190"[^>]*height="24"/);
    // The dark tile is padded, so its logo is drawn smaller than a plain one.
    const smtWidth = Number(html.match(/alt="SMT"[^>]*width="(\d+)"/)?.[1]);
    expect(smtWidth).toBeLessThan(80);
  });
});

describe('Section', () => {
  it('puts the title in an h2 and carries the id for links', () => {
    const html = renderToStaticMarkup(
      <Section id="past" title="Past conferences" tone="pale">
        <p>Body</p>
      </Section>
    );
    expect(html).toMatch(/^<section id="past" class="tone-pale">/);
    expect(html).toContain('<h2');
    expect(html).toContain('Past conferences</h2>');
  });

  it('still shows the action when there is no title', () => {
    for (const tone of ['white', 'gold'] as const) {
      const html = renderToStaticMarkup(
        <Section tone={tone} action={<a href="/x/">More</a>}>
          <p>Body</p>
        </Section>
      );
      expect(html).toContain('<a href="/x/">More</a>');
      expect(html).not.toContain('<h2');
    }
  });

  it('leaves out the heading when there is no title', () => {
    expect(
      renderToStaticMarkup(
        <Section>
          <p>Body</p>
        </Section>
      )
    ).not.toContain('<h2');
  });
});

describe('SiteLink', () => {
  const link = (href: string) =>
    renderToStaticMarkup(<SiteLink href={href}>Go</SiteLink>);

  it('opens another website in a new tab, with a mark and words that say so', () => {
    const html = link('https://example.com/');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('<svg');
    expect(textOf(<SiteLink href="https://example.com/">Go</SiteLink>)).toBe(
      newTab('Go')
    );
  });

  it('keeps the words when the mark is left out', () => {
    const logo = (
      <SiteLink href="https://example.com/" withoutMark>
        Go
      </SiteLink>
    );
    expect(renderToStaticMarkup(logo)).not.toContain('<svg');
    expect(textOf(logo)).toBe(newTab('Go'));
  });

  it.each(['/about/', '/conference/#past', '#photos', 'mailto:a@example.com'])(
    'opens %s in the same tab, with nothing added',
    (href) => {
      expect(link(href)).not.toContain('target');
      expect(link(href)).toContain('>Go</a>');
    }
  );
});

describe('ClubList', () => {
  const clubs = [
    {
      id: 'm1',
      name: 'UTSPAN',
      fullName: 'University of Toronto Sports Analytics Student Group',
      university: 'University of Toronto',
      logo: '/img/clubs/utspan_logo.webp',
      url: 'https://linktr.ee/utspan',
    },
  ];

  it('shows the short name and university, and the full name only when asked', () => {
    expect(textOf(<ClubList clubs={clubs} />)).toBe(
      newTab('UTSPAN University of Toronto')
    );
    expect(textOf(<ClubList clubs={clubs} showFullNames />)).toBe(
      newTab(
        'UTSPAN University of Toronto Sports Analytics Student Group University of Toronto'
      )
    );
  });
});

describe('ErrorPage', () => {
  it('offers a way on without showing what went wrong inside', () => {
    const error = new Error('TypeError: secret stack at file.js:12');
    const html = renderToStaticMarkup(
      <ErrorPage error={error} reset={() => {}} />
    );
    expect(html).toContain('<h1');
    expect(html).toContain('<button');
    expect(html).toContain('href="/"');
    expect(html).not.toContain('secret');
    expect(html).not.toContain('file.js');
  });
});
