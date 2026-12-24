import type { ReactNode } from 'react';

import SiteLink from './SiteLink';

const variants = {
  /** The main button on blue or purple. */
  gold: 'bg-gold text-ink hover:bg-gold-hover',
  /** The main button on white or pale blue. */
  blue: 'bg-blue text-white hover:bg-blue-hover',
  /** The button on gold. */
  ink: 'bg-ink text-white hover:bg-ink-hover',
  /** A second button beside a gold one. Only for blue backgrounds. */
  outline: 'border-white bg-blue text-white hover:bg-blue-hover-light',
};

/**
 * How a button looks. Also for a real <button>, as on the error page.
 * A long label wraps between words. The side padding stops growing on a
 * small phone with very large text, where a long word needs the width. On
 * paper every button is dark words in a box.
 */
export const buttonClass = (variant: keyof typeof variants = 'blue') =>
  `inline-block max-w-full rounded-sm border-2 border-transparent px-[min(1.375rem,5vw)] py-3.25 text-center font-bold wrap-anywhere no-underline hover:underline print:border-ink print:bg-white print:text-ink ${variants[variant]}`;

/**
 * How a link that stands alone looks (one that is not inside a sentence):
 * bold, and tall enough to tap (44px).
 */
export const textLinkClass = 'inline-block py-2.5 font-bold';

type ButtonProps = {
  href: string;
  variant?: keyof typeof variants;
  children: ReactNode;
};

/** A link that looks like a button. It works for pages, #sections and other sites. */
export default function Button({
  href,
  variant = 'blue',
  children,
}: ButtonProps) {
  return (
    <SiteLink href={href} className={buttonClass(variant)}>
      {children}
    </SiteLink>
  );
}
