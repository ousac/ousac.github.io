/**
 * The address of an email link. Clicking it opens the visitor's mail app with
 * the subject filled in, if there is one. The subjects are `emailSubjects` in
 * content/settings.ts.
 *
 * Do not build the link with URLSearchParams: it writes a space as "+", and
 * mail apps show the "+".
 */
export const mailto = (address: string, subject?: string): string =>
  subject
    ? `mailto:${address}?subject=${encodeURIComponent(subject)}`
    : `mailto:${address}`;
