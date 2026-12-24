'use client';

import Image from 'next/image';
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';

type GalleryPhoto = {
  src: string;
  /** What the photo shows, for people who cannot see it. */
  alt: string;
  /** The file's real size in pixels. */
  width: number;
  height: number;
};

type PhotoGalleryProps = {
  photos: GalleryPhoto[];
  /** Read out when the viewer opens, such as "OUSAC 2026 photos". */
  label: string;
};

const buttonClass =
  'cursor-pointer rounded-sm border-2 border-white px-5 py-2.5 font-bold hover:bg-white/15 hover:underline';

/**
 * A grid of photos. Each one is a link to its full-size file, so it works
 * with JavaScript off. With JavaScript, the link opens the photo in a viewer
 * on the same page instead: arrow keys move between photos and Escape closes.
 */
export default function PhotoGallery({ photos, label }: PhotoGalleryProps) {
  const viewer = useRef<HTMLDialogElement>(null);
  // The photo link that opened the viewer. Focus goes back to it on closing.
  const opener = useRef<HTMLAnchorElement>(null);
  // Which photo the viewer shows, or null while it is closed.
  const [shown, setShown] = useState<number | null>(null);
  const photo = shown === null ? null : photos[shown];
  const isOpen = shown !== null;

  // While the viewer is open the page behind it stays still. It is let go
  // however the viewer closes, and if the page is left with it open.
  useEffect(() => {
    if (!isOpen) return;
    const page = document.documentElement;
    const before = page.style.overflow;
    page.style.overflow = 'hidden';
    return () => {
      page.style.overflow = before;
    };
  }, [isOpen]);

  const open = (event: MouseEvent<HTMLAnchorElement>, index: number) => {
    // Ctrl, Cmd or Shift with a click still opens the file in a new tab.
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    opener.current = event.currentTarget;
    setShown(index);
    viewer.current?.showModal();
  };

  // Past either end, carry on from the other.
  const move = (by: number) =>
    setShown((index) =>
      index === null ? null : (index + by + photos.length) % photos.length
    );

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowLeft') move(-1);
    if (event.key === 'ArrowRight') move(1);
  };

  return (
    <>
      {/* Rows of photos at one height, each in its own shape: nothing is
          cropped, so nobody's face is cut off. Heights are in px so the rows
          still fit a phone when the visitor's text is very large. */}
      <ul className="flex flex-wrap gap-3 md:gap-4">
        {photos.map((item, index) => (
          <li key={item.src}>
            <a
              href={item.src}
              onClick={(event) => open(event, index)}
              className="block"
            >
              <Image
                src={item.src}
                alt={item.alt}
                width={item.width}
                height={item.height}
                className="bg-ink/10 h-[144px] w-auto hover:opacity-85 md:h-[192px]"
              />
            </a>
          </li>
        ))}
      </ul>

      {/* The browser's own dialog: it keeps focus inside, closes on Escape
          and hides the rest of the page from screen readers. On a short
          screen the photo keeps a useful height and the viewer scrolls. */}
      <dialog
        ref={viewer}
        aria-label={label}
        onKeyDown={onKeyDown}
        onClose={() => {
          setShown(null);
          opener.current?.focus();
        }}
        className="tone-ink open:appear fixed inset-0 h-dvh max-h-none w-screen max-w-none flex-col gap-3 overflow-y-auto overscroll-contain p-4 open:flex"
      >
        {/* First, so it has the focus and is on screen when the viewer opens. */}
        <p className="flex justify-end">
          <button
            type="button"
            onClick={() => viewer.current?.close()}
            className={buttonClass}
          >
            Close
          </button>
        </p>
        {photo && (
          <>
            <div className="relative min-h-[240px] flex-1">
              {/* Centred, and never drawn larger than the file. Its
                  description is the caption below, so it is read out once. */}
              <Image
                key={photo.src}
                src={photo.src}
                alt=""
                width={photo.width}
                height={photo.height}
                loading="eager"
                className="appear absolute inset-0 m-auto h-auto max-h-full w-auto max-w-full"
              />
            </div>
            {/* Read out each time the photo changes. */}
            <p aria-live="polite" aria-atomic="true" className="text-center">
              <span className="block font-bold">
                Photo {shown! + 1} of {photos.length}
              </span>
              <span className="mx-auto block max-w-[45rem]">{photo.alt}</span>
            </p>
          </>
        )}
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => move(-1)}
            className={buttonClass}
          >
            Previous
          </button>
          <button type="button" onClick={() => move(1)} className={buttonClass}>
            Next
          </button>
        </div>
      </dialog>
    </>
  );
}
