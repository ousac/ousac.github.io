// Toronto dates and times as computers exchange them.
import { describe, expect, it } from 'vitest';

import { torontoDateTime } from '@/lib/dates';

describe('torontoDateTime', () => {
  it('is four hours behind UTC in summer time and five in winter', () => {
    expect(torontoDateTime('2027-07-01', '09:00')).toBe(
      '2027-07-01T09:00:00-04:00'
    );
    expect(torontoDateTime('2027-01-16', '09:00')).toBe(
      '2027-01-16T09:00:00-05:00'
    );
  });

  // The clocks change at 2 am, so the offset differs within the day.
  it.each([
    // They go forward: winter time, then summer time.
    ['2027-03-14', '00:30', '-05:00'],
    ['2027-03-14', '03:30', '-04:00'],
    ['2027-03-14', '06:30', '-04:00'],
    ['2027-03-14', '09:00', '-04:00'],
    // They go back: summer time, then winter time.
    ['2027-11-07', '00:30', '-04:00'],
    ['2027-11-07', '02:30', '-05:00'],
    ['2027-11-07', '05:30', '-05:00'],
    ['2027-11-07', '09:00', '-05:00'],
  ])('on %s at %s it is %s from UTC', (date, time, offset) => {
    expect(torontoDateTime(date, time)).toBe(`${date}T${time}:00${offset}`);
  });
});
