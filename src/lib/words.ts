const WORDS = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
];

/** 5 -> 'five'. Numbers over ten stay as digits: 12 -> '12'. */
export function numberInWords(value: number): string {
  return WORDS[value] ?? String(value);
}

/** 'Thanks, SMT' -> 'Thanks, SMT.' One that already ends in a full stop stays as it is. */
export const withFullStop = (sentence: string): string =>
  sentence.endsWith('.') ? sentence : `${sentence}.`;

/** [2025, 2026, 2027] -> '2025, 2026 and 2027' */
export function listInWords(items: (string | number)[]): string {
  if (items.length < 2) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
}
