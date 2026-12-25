import type { Metadata } from 'next';
import Link from 'next/link';

import Button, { textLinkClass } from '@/components/Button';
import TextPage from '@/components/TextPage';
import { settings } from '@/lib/content';
import { conferenceRoute, routes } from '@/lib/routes';

// Next.js keeps this page out of search results by itself (noindex).
export const metadata: Metadata = { title: 'Page not found' };

/** Shown for any address the site does not have. Plain links, no JavaScript needed. */
export default function NotFound() {
  const year = settings.currentYear;

  return (
    <TextPage title="Page not found">
      <p>
        There is no page at this address. It may have moved, or the link may be
        mistyped.
      </p>
      <p className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <Button href={routes.home}>Go to the homepage</Button>
        <Link href={conferenceRoute(year)} className={textLinkClass}>
          See the OUSAC {year} conference
        </Link>
      </p>
    </TextPage>
  );
}
