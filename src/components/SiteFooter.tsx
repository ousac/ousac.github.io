import { settings } from '@/lib/content';
import { mailto } from '@/lib/mailto';
import { routes } from '@/lib/routes';

import SiteLink from './SiteLink';

/** The dark bar at the bottom of every page. Links come from content/settings.ts. */
export default function SiteFooter() {
  const links = [
    { label: 'Instagram', href: settings.socials.instagram },
    { label: 'LinkedIn', href: settings.socials.linkedin },
    { label: 'X', href: settings.socials.x },
    // The address itself, so it can be copied when no mail app is set up.
    {
      label: settings.email,
      href: mailto(settings.email, settings.emailSubjects.footer),
    },
    { label: 'Code of conduct', href: routes.conduct },
    { label: 'Privacy', href: routes.privacy },
  ];

  return (
    <footer className="tone-ink text-sm print:hidden">
      <div className="max-w-site px-edge mx-auto flex flex-wrap items-center justify-between gap-x-12 gap-y-5 py-12">
        <p className="max-w-[21.25rem]">
          {settings.name}. {settings.footerNote}
        </p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-1">
          {links.map((link) => (
            <SiteLink
              key={link.label}
              href={link.href}
              className="min-w-11 py-2.5 text-center wrap-anywhere"
            >
              {link.label}
            </SiteLink>
          ))}
        </nav>
      </div>
    </footer>
  );
}
