'use client';

import type { ComponentProps } from 'react';

/**
 * A link to a #section of the same page, which glides there. Smooth
 * scrolling is on only for the moment of the press (see globals.css). Left
 * on, browsers would also glide on Back and when a page opens at a #section.
 */
export default function SectionLink(props: ComponentProps<'a'>) {
  return (
    <a
      {...props}
      onClick={() => {
        const page = document.documentElement;
        page.dataset.gliding = '';
        setTimeout(() => delete page.dataset.gliding, 500);
      }}
    />
  );
}
