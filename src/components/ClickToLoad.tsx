'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

import { textLinkClass } from './Button';
import SiteLink from './SiteLink';

type ClickToLoadProps = {
  /** Read out for the frame, such as "OUSAC 2026 talks on YouTube". */
  title: string;
  /** The address the frame loads once the button is pressed. */
  src: string;
  buttonLabel: string;
  /** The same thing as a plain link, for visitors who would rather leave. */
  fallbackHref: string;
  fallbackLabel: string;
  /**
   * One of our own photos to show behind the button, as a path such as
   * /img/archive/2026/name.webp. Decoration only. Left out, the box is plain.
   */
  poster?: string;
  /** 'map' is less tall than 'video'. */
  shape?: 'video' | 'map';
};

/**
 * A YouTube player or Google map that loads only when the visitor asks, so
 * those sites hear nothing about anyone who does not press the button. The
 * plain link beside it always works, with JavaScript off too.
 */
export default function ClickToLoad({
  title,
  src,
  buttonLabel,
  fallbackHref,
  fallbackLabel,
  poster,
  shape = 'video',
}: ClickToLoadProps) {
  // The map's height is in px so it does not grow with the visitor's text
  // size. It is a least height: very large text can make the button or the
  // loading message need more. The space around the button is in px too, and
  // wider than its focus ring.
  const boxSize =
    shape === 'video' ? 'aspect-video' : 'min-h-[180px] md:min-h-[256px]';
  const [loaded, setLoaded] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);

  // The button is gone once pressed, so keyboard focus moves to the frame.
  useEffect(() => {
    if (loaded) frame.current?.focus();
  }, [loaded]);

  return (
    <div>
      {/* The button needs JavaScript. Without it only the link is shown. */}
      <noscript>
        <style>{'.click-to-load { display: none }'}</style>
      </noscript>
      {loaded ? (
        // The frame lies over the message and hides it once it has loaded.
        <div className={`tone-ink grid ${boxSize}`}>
          <p
            aria-hidden="true"
            className="col-start-1 row-start-1 self-center p-[16px] text-center wrap-anywhere print:hidden"
          >
            Loading. If nothing shows here, use the link below.
          </p>
          <iframe
            ref={frame}
            title={title}
            src={src}
            className="relative col-start-1 row-start-1 size-full"
            allow="fullscreen; picture-in-picture; encrypted-media"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      ) : (
        <div
          className={`click-to-load tone-ink relative flex ${boxSize} items-center justify-center p-[16px] print:hidden`}
        >
          {poster && (
            <>
              <Image
                src={poster}
                alt=""
                fill
                sizes="(min-width: 50rem) 50rem, 100vw"
                className="object-cover"
              />
              {/* Darkens the photo so the button and its focus ring stay
                  clear on any picture. */}
              <div className="bg-ink/75 absolute inset-0" />
            </>
          )}
          <button
            type="button"
            onClick={() => setLoaded(true)}
            className="bg-gold hover:bg-gold-hover text-ink relative max-w-full cursor-pointer rounded-sm px-5.5 py-3.25 font-bold wrap-anywhere hover:underline"
          >
            {buttonLabel}
          </button>
        </div>
      )}
      <p className="mt-2">
        <SiteLink href={fallbackHref} className={textLinkClass}>
          {fallbackLabel}
        </SiteLink>
      </p>
    </div>
  );
}
