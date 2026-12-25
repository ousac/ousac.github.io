'use client';

import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react';

import {
  getConferencePhase,
  type ConferencePhase,
} from '@/lib/conference-phase';

type PhaseSwitchProps = {
  /** The conference day as YYYY-MM-DD, or left out if not announced. */
  date?: string;
  /** The state when the site was built. The built page shows this one. */
  initialPhase: ConferencePhase;
  /**
   * What to show in each state. Only one is on the page at a time. Give two
   * states the same view (one variable, used twice) when they look the same.
   */
  views: Record<ConferencePhase, ReactNode>;
};

const MINUTE = 60_000;
const PHASES: ConferencePhase[] = ['tba', 'upcoming', 'live', 'past'];

/**
 * The old view is gone. If one of its buttons had the focus, moves it to the
 * new view's heading, so keyboard and screen reader users are not sent back
 * to the top of the page.
 */
function keepFocusIn(view: HTMLElement | null) {
  if (view?.contains(document.activeElement)) return;
  // The page title if this view has it, or else the view's own heading.
  const heading = view?.querySelector<HTMLElement>('h1, h2, h3');
  // A heading takes focus only once it is told it may.
  if (heading && !heading.hasAttribute('tabindex')) heading.tabIndex = -1;
  heading?.focus();
}

/**
 * The browser went to the link's #section in the old view, and the new one
 * is not the same height. Goes to where the section is now, or to the top if
 * it is gone (an old link to #register after the conference).
 */
function goToLinkedSection() {
  const sectionId = window.location.hash.slice(1);
  if (!sectionId) return;
  const section = document.getElementById(sectionId);
  if (section) section.scrollIntoView();
  else window.scrollTo(0, 0);
}

/**
 * Shows the view for today's date in Toronto. The site is only rebuilt when
 * someone edits it, so the built page may be out of date: the browser checks
 * the date itself and switches if needed. Without JavaScript, visitors keep
 * the view from the last build.
 */
export default function PhaseSwitch({
  date,
  initialPhase,
  views,
}: PhaseSwitchProps) {
  const container = useRef<HTMLDivElement>(null);
  // True if the keyboard focus was inside the view at the last date check.
  const focusWasInside = useRef(false);
  // True until the date is checked again: a change before that is the page
  // loading, and one after it happens while someone may be reading.
  const loading = useRef(true);

  // Look at the date again once a minute while the page is on screen, and
  // when the visitor comes back to the tab, so a page left open through
  // midnight moves on to the next state.
  const subscribe = useCallback((recheck: () => void) => {
    const check = () => {
      if (document.visibilityState !== 'visible') return;
      loading.current = false;
      focusWasInside.current =
        container.current?.contains(document.activeElement) ?? false;
      recheck();
    };
    document.addEventListener('visibilitychange', check);
    const timer = setInterval(check, MINUTE);
    return () => {
      document.removeEventListener('visibilitychange', check);
      clearInterval(timer);
    };
  }, []);

  const phase = useSyncExternalStore(
    subscribe,
    () => getConferencePhase(date, new Date()),
    // While the page loads, match the built page exactly.
    () => initialPhase
  );

  // After the view has changed. It can also change to the built one, when the
  // visitor's clock was behind the build.
  useEffect(() => {
    if (focusWasInside.current) keepFocusIn(container.current);
    if (loading.current && phase !== initialPhase) goToLinkedSection();
  }, [phase, initialPhase]);

  return (
    // `data-phase` lets the browser tests wait for the state they expect.
    // `data-changed` tells globals.css not to draw the court lines again.
    <div
      ref={container}
      data-phase={phase}
      data-changed={phase !== initialPhase || undefined}
    >
      {/* The key makes each different view a fresh piece of page. Without it
          the old buttons would be reused with new words, focus and all. Two
          states given the very same view share a key, so nothing is redrawn
          and focus stays put when one turns into the other. */}
      <Fragment key={PHASES.find((other) => views[other] === views[phase])}>
        {views[phase]}
      </Fragment>
    </div>
  );
}
