// The other tests take students' words out of a page before reading what the
// site itself says, so that list must not hold more than words.
import { expect, test } from '@playwright/test';

import { textsIn } from './content';

test('settings such as a status are not taken for words students wrote', () => {
  const year = {
    event: { summary: 'A day of talks.', registration: { status: 'open' } },
    speakers: [{ id: 's1', lastName: 'Okafor', category: 'keynote' }],
    schedule: [
      { id: 'k1', title: 'Welcome', type: 'talk', speakerIds: ['s1'] },
    ],
    sponsors: [{ id: 'sp1', name: 'Example Co', tier: 'Gold' }],
  };

  expect(textsIn(year)).toEqual([
    'A day of talks.',
    'Okafor',
    'Welcome',
    'Example Co',
  ]);
});
