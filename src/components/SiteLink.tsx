import Link from 'next/link';
import type { ComponentProps } from 'react';

import SectionLink from './SectionLink';

type SiteLinkProps = Omit<ComponentProps<'a'>, 'href'> & {
  href: string;
  /**
   * Leaves out the drawn mark, never the words: for a picture, or a link
   * that puts the mark somewhere else itself.
   */
  withoutMark?: boolean;
};

/**
 * A link to anywhere. It looks at the address and does the right thing:
 * another website opens in a new tab and says so, while our own pages,
 * #sections and email addresses stay in this one.
 */
export default function SiteLink({
  href,
  withoutMark = false,
  children,
  ...rest
}: SiteLinkProps) {
  if (/^https?:/.test(href)) {
    return (
      <a href={href} target="_blank" {...rest}>
        {children}
        {!withoutMark && <NewTabMark />}
        <span className="sr-only print:hidden"> (opens in a new tab)</span>
      </a>
    );
  }
  // Not Next.js's Link: it scrolls, but leaves the keyboard's place behind.
  if (href.startsWith('#')) {
    return (
      <SectionLink href={href} {...rest}>
        {children}
      </SectionLink>
    );
  }
  if (href.startsWith('mailto:')) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} {...rest}>
      {children}
    </Link>
  );
}

/** Two overlapping windows: this link opens in a new tab. */
export function NewTabMark() {
  return (
    <span aria-hidden="true" className="new-tab">
      <svg viewBox="0 0 12 12">
        <path d="M3.5 3.5V1H11V8.5H8.5M1 3.5H8.5V11H1Z" />
      </svg>
    </span>
  );
}
