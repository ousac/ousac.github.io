'use client'; // Next.js needs the error page to run in the browser.

import { useEffect } from 'react';

import { buttonClass } from '@/components/Button';
import TextPage from '@/components/TextPage';
import { routes } from '@/lib/routes';

type ErrorPageProps = {
  error: Error & { digest?: string };
  /** Tries to show the page again. */
  reset: () => void;
};

/**
 * Shown in place of a page that broke while loading. The details go to the
 * browser's console for whoever is fixing it; visitors only get a way on.
 */
export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <TextPage title="Something went wrong">
      <p>
        This page did not load properly. Try again, or start from the homepage.
      </p>
      <p className="flex flex-wrap items-center gap-3.5">
        <button
          type="button"
          onClick={reset}
          className={`cursor-pointer ${buttonClass()}`}
        >
          Try again
        </button>
        <a href={routes.home} className="inline-block px-2 py-2.5 font-bold">
          Go to the homepage
        </a>
      </p>
    </TextPage>
  );
}
