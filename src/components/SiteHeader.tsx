'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { isCurrentPage, mainNav, routes } from '@/lib/routes';

import MobileMenu from './MobileMenu';

type SiteHeaderProps = {
  /** The short site name shown beside the badge. */
  name: string;
  /** The year the "Conference" link opens. */
  conferenceYear: number;
};

/** The blue bar on every page: badge, then links (a Menu button on phones). */
export default function SiteHeader({ name, conferenceYear }: SiteHeaderProps) {
  const pathname = usePathname();
  const items = mainNav(conferenceYear).map((item) => ({
    ...item,
    current: isCurrentPage(item, pathname),
  }));

  return (
    // z-20 keeps the header above the page, so the phone menu opens over it.
    <header className="tone-blue relative z-20">
      {/* `relative` so the phone menu hangs from this row, inside the page edges. */}
      <div className="max-w-site px-edge relative mx-auto flex flex-wrap items-center justify-between gap-x-6 py-3.5 max-md:min-h-(--header-height)">
        <Link
          href={routes.home}
          className="flex items-center gap-3 text-xl font-extrabold font-stretch-[118%] no-underline"
        >
          <Image
            src="/img/ousac-logo-header.webp"
            alt=""
            width={48}
            height={48}
            priority
          />
          {name}
        </Link>

        <nav
          aria-label="Main"
          className="hidden flex-wrap items-center gap-x-7 text-sm font-semibold md:flex print:hidden"
        >
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.current ? 'page' : undefined}
              className={`border-b-4 py-2.5 no-underline ${
                item.current
                  ? 'border-gold'
                  : // A Windows contrast theme draws a see-through line in
                    // the text colour, so there it gets the page's own.
                    'border-transparent hover:border-white forced-colors:border-[Canvas]'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <MobileMenu items={items} />
      </div>
    </header>
  );
}
