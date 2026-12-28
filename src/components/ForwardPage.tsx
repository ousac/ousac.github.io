import type { Metadata } from 'next';
import Link from 'next/link';

import { conferences, settings } from '@/lib/content';
import { fitDescription, linkPreview } from '@/lib/metadata';
import { oldLinks, type OldLink } from '@/lib/old-links';

import { textLinkClass } from './Button';
import TextPage from './TextPage';

function linkFrom(from: string): OldLink {
  const link = oldLinks(conferences, settings.currentYear).find(
    (entry) => entry.from === from
  );
  if (!link) {
    throw new Error(
      `${from} is not in the list of old addresses in src/lib/old-links.ts.`
    );
  }
  return link;
}

/**
 * What search engines read on a forwarding page: the real page is the new one
 * (without any #section). There is no "noindex": Google treats an instant
 * refresh as a permanent move and advises against noindex on one.
 *
 * Old links are still shared in chats, so the preview names the new page.
 */
export function forwardMetadata(from: string): Metadata {
  const { to, label } = linkFrom(from);
  const path = to.split('#')[0];

  return {
    title: 'This page has moved',
    alternates: { canonical: path },
    ...linkPreview({
      title: `Go to ${label}`,
      description: fitDescription(settings.description),
      path,
    }),
  };
}

/**
 * A page left at an address the old site used. It sends the browser to the
 * new address at once, with no JavaScript needed. The site is plain files,
 * so the server cannot forward by itself. The link is for the rare browser
 * that does not follow.
 *
 * `from` is one of the addresses in src/lib/old-links.ts.
 */
export default function ForwardPage({ from }: { from: string }) {
  const { to, label } = linkFrom(from);

  return (
    <>
      {/* React moves this tag into the page's <head>. */}
      <meta httpEquiv="refresh" content={`0;url=${to}`} />
      <TextPage title="This page has moved.">
        <p>
          <Link href={to} className={textLinkClass}>
            Go to {label}
          </Link>
        </p>
      </TextPage>
    </>
  );
}
