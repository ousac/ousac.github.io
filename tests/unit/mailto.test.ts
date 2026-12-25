import { describe, expect, it } from 'vitest';

import { settings } from '@/lib/content';
import { settingsSchema } from '@/lib/content/schema';
import { mailto } from '@/lib/mailto';

const ADDRESS = 'hello@example.org';

/** The subject a mail app reads from a link: %20 is a space, "+" is a plus. */
function subjectIn(link: string): string {
  const [, query] = link.split('?');
  expect(query).toMatch(/^subject=[^&#+\s]+$/);
  return decodeURIComponent(query.slice('subject='.length));
}

describe('mailto', () => {
  it('opens an empty email when there is no subject', () => {
    expect(mailto(ADDRESS)).toBe('mailto:hello@example.org');
  });

  it('writes a space as %20', () => {
    expect(mailto(ADDRESS, 'A short question')).toBe(
      'mailto:hello@example.org?subject=A%20short%20question'
    );
  });

  it.each([
    'Our club’s question',
    "Our club's question",
    'Talks & photos: 100% yes? #1 + more = good',
    'Conférence à Montréal',
    'A long subject '.repeat(20).trim(),
  ])('keeps every character of "%s"', (subject) => {
    expect(subjectIn(mailto(ADDRESS, subject))).toBe(subject);
  });
});

describe('emailSubjects in content/settings.ts', () => {
  const withSubject = (sponsor: string) =>
    settingsSchema.safeParse({
      ...settings,
      emailSubjects: { ...settings.emailSubjects, sponsor },
    });

  it('accepts a short subject', () => {
    expect(withSubject('A short question').success).toBe(true);
  });

  it.each([
    ['is empty', ' ', 'This is empty.'],
    ['is too long for a phone', 'a'.repeat(61), '60 characters'],
    ['names a year', 'Sponsoring in 2031', 'Leave the year out'],
  ])('refuses one that %s', (_, subject, message) => {
    expect(withSubject(subject).error?.issues[0].message).toContain(message);
  });
});
