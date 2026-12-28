import type { ReactNode } from 'react';

type TextPageProps = {
  /** The page's only h1. */
  title: string;
  children: ReactNode;
};

/**
 * A page that is mostly reading: a policy, "not found" or a short notice.
 * The title sits on white and the text keeps to a width that is easy to read.
 * Headings, paragraphs and lists inside are spaced here, so the page itself
 * is plain h2, p and ul tags. The h2s are small and of normal width, like an
 * h3 elsewhere: a policy has many of them, with long words.
 */
export default function TextPage({ title, children }: TextPageProps) {
  return (
    <section className="tone-white">
      <div className="max-w-site px-edge mx-auto py-18 print:py-6">
        <h1>{title}</h1>
        <div className="mt-8 max-w-[38.75rem] wrap-anywhere [&_h2]:mt-14 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:tracking-normal [&_h2]:font-stretch-normal [&_li]:mt-2 [&_p]:mt-4.5 [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-6">
          {children}
        </div>
      </div>
    </section>
  );
}
