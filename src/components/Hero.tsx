import type { ReactNode } from 'react';

import CourtLines from './CourtLines';

type HeroProps = {
  /** The page's only h1. */
  title: string;
  /** The gold line under the title, such as the date and city. */
  lead?: ReactNode;
  /** One or two buttons. */
  actions?: ReactNode;
  /** A small line under the buttons. */
  note?: ReactNode;
  /** The paragraph. */
  children?: ReactNode;
  /**
   * On phones, make the hero fill the screen below the header, with the
   * court showing under the text. For the homepage, where the hero
   * changes with the date after the page loads: the sections below start off
   * screen, so they do not jump when it changes.
   */
  fillsPhoneScreen?: boolean;
  /**
   * From tablets up, a shorter hero, so what the visitor came for is on the
   * first screen of a laptop. For the pages inside the site; the homepage and
   * the conference pages lead with the full one.
   */
  short?: boolean;
};

/** The blue block at the top of a page. */
export default function Hero({
  title,
  lead,
  actions,
  note,
  children,
  fillsPhoneScreen = false,
  short = false,
}: HeroProps) {
  return (
    <section
      className={`tone-blue relative overflow-hidden ${fillsPhoneScreen ? 'max-md:min-h-[calc(100svh-var(--header-height))] print:min-h-0!' : ''}`}
    >
      <CourtLines short={short} />
      {/* From tablets up the hero is at least as tall as the lines are wide
          (see CourtLines), so the court is not drawn small in a short hero. */}
      <div
        className={`max-w-site px-edge relative mx-auto pt-8 pb-14 md:flex md:flex-col md:justify-center print:min-h-0! print:py-6! ${
          short
            ? 'md:min-h-[min(40vw,22rem)] md:py-12'
            : 'md:min-h-[min(48vw,46rem)] md:py-[clamp(3rem,8vw,6rem)]'
        }`}
      >
        {/* From tablets up the text keeps to the left, beside the lines. */}
        <div
          className={`${short ? 'md:max-w-[58%]' : 'md:max-w-[48%]'} print:max-w-none!`}
        >
          {/* It can take focus so PhaseSwitch can move focus here. */}
          <h1 tabIndex={-1} className="max-w-[38.75rem]">
            {title}
          </h1>
          {/* On phones the lines behind it stop at a blue box: gold words
              over them would be hard to read. */}
          {lead && (
            <p className="text-lead text-gold print:text-ink max-md:not-print:bg-blue mt-6 w-fit font-bold">
              {lead}
            </p>
          )}
          {children && (
            <p className="mt-4.5 max-w-[31.25rem] text-lg">{children}</p>
          )}
          {/* Always under each other on phones: two that only just fit side by
              side would jump when the page's own font arrives. */}
          {actions && (
            <div className="mt-7.5 flex flex-wrap gap-3.5 max-sm:flex-col max-sm:items-start">
              {actions}
            </div>
          )}
          {note && <p className="mt-4 text-sm">{note}</p>}
        </div>
      </div>
    </section>
  );
}
