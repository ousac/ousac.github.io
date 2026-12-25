import { describe, expect, it } from 'vitest';
import { getConferencePhase } from '@/lib/conference-phase';
import { formatDate, formatTime } from '@/lib/dates';

describe('getConferencePhase', () => {
  it('is "tba" when the year has no date', () => {
    expect(getConferencePhase(undefined, new Date())).toBe('tba');
  });

  it('follows the Toronto calendar day, not UTC or the visitor zone', () => {
    const phaseAt = (iso: string) =>
      getConferencePhase('2027-03-20', new Date(iso));

    expect(phaseAt('2027-03-20T03:59:00Z')).toBe('upcoming'); // 11:59 pm Mar 19 Toronto
    expect(phaseAt('2027-03-20T04:00:00Z')).toBe('live'); // midnight Toronto (EDT)
    expect(phaseAt('2027-03-21T03:59:00Z')).toBe('live');
    expect(phaseAt('2027-03-21T04:00:00Z')).toBe('past');
  });

  it('handles the EST side of the clock change', () => {
    // 11:59 pm Feb 28 in Toronto, which is UTC-5 until the clocks change.
    expect(
      getConferencePhase('2027-03-01', new Date('2027-03-01T04:59:00Z'))
    ).toBe('upcoming');
    expect(
      getConferencePhase('2027-03-01', new Date('2027-03-01T05:00:00Z'))
    ).toBe('live');
  });

  it('compares across months and years', () => {
    expect(
      getConferencePhase('2027-03-20', new Date('2026-12-23T15:00:00Z'))
    ).toBe('upcoming');
    expect(
      getConferencePhase('2026-03-14', new Date('2026-12-23T15:00:00Z'))
    ).toBe('past');
  });
});

describe('formatDate', () => {
  it('writes the full weekday and date', () => {
    expect(formatDate('2027-03-20')).toBe('Saturday, March 20, 2027');
    expect(formatDate('2025-03-01')).toBe('Saturday, March 1, 2025');
  });
});

describe('formatTime', () => {
  it('turns 24-hour times into 12-hour times', () => {
    expect(formatTime('09:00')).toBe('9:00 am');
    expect(formatTime('12:00')).toBe('12:00 pm');
    expect(formatTime('13:30')).toBe('1:30 pm');
    expect(formatTime('00:05')).toBe('12:05 am');
  });
});
