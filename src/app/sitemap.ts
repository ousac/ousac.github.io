import type { MetadataRoute } from 'next';

import { conferences } from '@/lib/content';
import { SITE_URL } from '@/lib/metadata';
import { sitePages } from '@/lib/routes';

export const dynamic = 'force-static';

// The list of pages comes from content/ (see sitePages), so a new year is
// added by itself. No "last changed" dates: the site cannot know them, and
// saying every page changed on every build teaches search engines to ignore
// them.
export default function sitemap(): MetadataRoute.Sitemap {
  return sitePages(conferences).map((page) => ({ url: `${SITE_URL}${page}` }));
}
