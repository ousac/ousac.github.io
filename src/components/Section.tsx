import type { ReactNode } from 'react';

type SectionProps = {
  /** Lets links jump here, such as /conference/#past. */
  id?: string;
  title?: string;
  tone?: 'white' | 'pale' | 'gold' | 'purple';
  /** A link or button that goes with the title. */
  action?: ReactNode;
  children: ReactNode;
};

/**
 * A full-width block of the page with its content kept to 1200px.
 *
 * White and pale sections put the title on top, with `action` at its right,
 * and the content below. Gold and purple sections are bands: the title and
 * content sit on the left and `action` on the right (a button, or the sponsor
 * logos), and they stack on phones.
 */
export default function Section({
  id,
  title,
  tone = 'white',
  action,
  children,
}: SectionProps) {
  const isBand = tone === 'gold' || tone === 'purple';

  return (
    <section id={id} className={`tone-${tone}`}>
      {isBand ? (
        <div
          className={`max-w-site px-edge mx-auto flex flex-wrap items-center justify-between gap-x-12 gap-y-8 ${tone === 'gold' ? 'py-11' : 'py-18'} print:py-6`}
        >
          <div className="min-w-0 flex-[1_1_21rem]">
            {title && (
              <h2 className={tone === 'gold' ? 'text-band' : undefined}>
                {title}
              </h2>
            )}
            <div className={title ? 'mt-4' : undefined}>{children}</div>
          </div>
          {action}
        </div>
      ) : (
        <div className="max-w-site px-edge mx-auto py-18 print:py-6">
          {(title || action) && (
            <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
              {title && <h2 className="max-w-[38.75rem]">{title}</h2>}
              {action}
            </div>
          )}
          {children}
        </div>
      )}
    </section>
  );
}
