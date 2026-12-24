import type { Metadata } from 'next';
import { Archivo } from 'next/font/google';
import './globals.css';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { settings } from '@/lib/content';
import { SITE_TITLE, SITE_URL, fitDescription } from '@/lib/metadata';

// The only font. `wdth` lets headings be wider than body text.
const archivo = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-archivo',
  display: 'swap',
});

// What a page gets when it sets nothing itself. Real pages set their own
// with pageMetadata (src/lib/metadata.ts). The icons are icon.png and
// apple-icon.png in this folder, which Next.js links by itself.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: `%s | ${settings.shortName}`,
  },
  description: fitDescription(settings.description),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-CA" className={archivo.variable}>
      <body className="tone-white flex min-h-screen flex-col">
        {/* Off screen until a keyboard user presses Tab. */}
        <a
          href="#content"
          className="bg-gold text-ink absolute top-2 left-2 z-30 -translate-y-[200%] rounded-sm px-4 py-3 font-bold focus:translate-y-0 print:hidden"
        >
          Skip to content
        </a>
        <SiteHeader
          name={settings.shortName}
          conferenceYear={settings.currentYear}
        />
        {/* The only <main>. Pages return sections, never their own <main>. */}
        <main id="content" tabIndex={-1} className="grow">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
