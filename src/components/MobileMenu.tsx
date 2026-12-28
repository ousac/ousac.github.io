'use client';

import Link from 'next/link';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import type { NavItem } from '@/lib/routes';

type MobileMenuProps = {
  items: (NavItem & { current: boolean })[];
};

const toggleClass = 'block px-1 py-3 font-bold';
// From this width up the header shows its links and this menu is hidden (`md`).
const DESKTOP = '(min-width: 48rem)';
const noSubscription = () => () => {};

/**
 * The phone menu. The page is first sent as a plain <details>, which opens
 * without JavaScript. Once JavaScript runs it becomes a real button, so
 * screen readers hear "expanded" or "collapsed", Escape closes it and focus
 * goes back to the button.
 *
 * The panel hangs from the header row (see SiteHeader), not from the button,
 * so it stays inside the page however large the text is.
 */
export default function MobileMenu({ items }: MobileMenuProps) {
  // False in the built page, true once JavaScript is running.
  const hasJavaScript = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false
  );
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const plainMenu = useRef<HTMLDetailsElement>(null);
  const wrapper = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  // Where focus was in the plain menu: 'button', a link's position, or nowhere.
  const focusToRestore = useRef<'button' | number | null>(null);

  // Someone may open the plain menu before JavaScript has loaded. Carry that
  // over to the button version: keep it open and keep their place.
  useLayoutEffect(() => {
    if (!hasJavaScript) {
      const details = plainMenu.current;
      if (!details?.open) return;
      const focused = document.activeElement;
      const linkIndex = [...details.querySelectorAll('a')].findIndex(
        (link) => link === focused
      );
      if (linkIndex >= 0) focusToRestore.current = linkIndex;
      else if (details.contains(focused)) focusToRestore.current = 'button';
      setOpen(true);
      return;
    }

    const place = focusToRestore.current;
    focusToRestore.current = null;
    if (place === 'button') button.current?.focus();
    else if (place !== null) {
      wrapper.current?.querySelectorAll('a')[place]?.focus();
    }
  }, [hasJavaScript]);

  /** Closes the menu and puts focus on the button, so it is never lost. */
  const closeToButton = () => {
    setOpen(false);
    button.current?.focus();
  };

  useEffect(() => {
    if (!open) return;

    // A tap anywhere else closes the menu.
    const closeIfOutside = (event: PointerEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    // So does Escape. The whole page listens, because Safari gives a clicked
    // or tapped button no focus, and the key press then misses the menu.
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeToButton();
    };
    // So does growing the window until the header shows its links instead.
    const desktop = window.matchMedia(DESKTOP);
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };

    document.addEventListener('pointerdown', closeIfOutside);
    document.addEventListener('keydown', closeOnEscape);
    desktop.addEventListener('change', closeOnDesktop);
    return () => {
      document.removeEventListener('pointerdown', closeIfOutside);
      document.removeEventListener('keydown', closeOnEscape);
      desktop.removeEventListener('change', closeOnDesktop);
    };
  }, [open]);

  // The min(…vw) sizes keep the panel wide enough for its words when the
  // visitor's text is very large on a small phone.
  const links = (hidden: boolean) => (
    <nav
      id={menuId}
      aria-label="Main"
      hidden={hidden}
      className="appear tone-white border-ink absolute top-full right-[min(1.5rem,5vw)] z-10 flex w-60 max-w-[calc(100%-min(3rem,10vw))] flex-col border-2 px-[min(1.25rem,5vw)] py-2 wrap-anywhere"
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.current ? 'page' : undefined}
          onClick={closeToButton}
          className={`py-3 ${item.current ? 'font-bold' : ''}`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );

  if (!hasJavaScript) {
    return (
      <details ref={plainMenu} className="md:hidden print:hidden">
        <summary
          className={`${toggleClass} list-none [&::-webkit-details-marker]:hidden`}
        >
          Menu
        </summary>
        {links(false)}
      </details>
    );
  }

  return (
    <div
      ref={wrapper}
      className="md:hidden print:hidden"
      onBlur={(event) => {
        // Close when Tab moves focus to something outside the menu. A tap on
        // a menu link can report no next element, so that case is left alone.
        const next = event.relatedTarget;
        if (next && !event.currentTarget.contains(next)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen(!open)}
        className={`${toggleClass} cursor-pointer hover:underline aria-expanded:underline`}
      >
        Menu
      </button>
      {links(!open)}
    </div>
  );
}
