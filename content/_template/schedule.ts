import type { ScheduleItem } from '@/lib/content/schema';

// Not needed until the schedule is ready.
// One { ... } block per part of the day. Replace the examples.
// Times are Toronto time on a 24-hour clock: 1:30 pm is '13:30'.
export const schedule: ScheduleItem[] = [
  {
    // A short code, different for each block.
    id: 'sch1',
    start: '09:00',
    // `end` and `description` can be left out.
    end: '09:50',
    title: 'Registration',
    description: 'Check-in and breakfast.',
    // 'keynote', 'panel', 'talk', 'break', 'social' or 'remarks'
    type: 'social',
    // Nobody is speaking, so the list is empty.
    speakerIds: [],
  },
  {
    id: 'sch2',
    start: '10:00',
    end: '10:30',
    title: 'Keynote 1',
    type: 'keynote',
    // The `id` of the speaker in speakers.ts. For two: ['s1', 's2']
    speakerIds: ['s1'],
  },
];
