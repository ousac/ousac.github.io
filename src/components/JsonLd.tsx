/**
 * Writes structured data (see src/lib/structured-data.ts) into the page for
 * search engines. Visitors never see it.
 *
 * Every "<" is written as its code, so words from content/ can never end the
 * script early; a reader of the data gets the same words back. This is the
 * way the Next.js guide gives:
 * https://nextjs.org/docs/app/guides/json-ld
 */
export default function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, '\\u003c'),
      }}
    />
  );
}
