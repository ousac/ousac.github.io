// Draws the pictures shown when a page is shared: one for the site and one
// for each conference year in content/, in the style of the blue block at
// the top of the pages. Run it after adding a year, or after changing a
// year's date or city, or the list of clubs:
//   npm run og
// It needs the internet (for the Archivo font) and takes a few seconds. The
// build prints a warning that names this command when a picture is missing
// or out of date, so there is no need to remember when to run it. Until
// then that year's links are shared with the general picture.
//
// The words on each picture come from src/lib/share-images.ts.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import sharp from 'sharp';

import { SIZE_LIMIT_BYTES } from './lib/image-rules.mjs';
import { startSiteLoader } from './lib/load-site.mjs';

const PUBLIC = 'public';
const RECORD = path.join('src', 'lib', 'share-images.json');
const WARN_BYTES = 300_000;

// The site's colours, from src/app/globals.css.
const BLUE = '#004aad';
const GOLD = '#f6cc25';
const LILAC = '#a58be0';

// How wide the court lines are on the 1200px wide picture. The whole drawing
// always shows (see src/components/CourtLines.tsx); the words get the rest.
const COURT_WIDTH = 532;

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The page that is photographed to make one picture. */
const pageFor = ({ heading, lead, note }, courtLines, { width, height }) => `
<!doctype html>
<html lang="en-CA">
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..800&display=block">
<style>
  * { margin: 0; box-sizing: border-box; }
  body {
    width: ${width}px; height: ${height}px; overflow: hidden;
    background: ${BLUE}; color: #fff;
    font-family: Archivo, sans-serif;
  }
  /* The court lines fill the right side, as in the hero. The lilac line runs
     on to the top and bottom edges. */
  svg { overflow: visible; position: absolute; top: 0; right: 0; width: ${COURT_WIDTH}px; height: ${height}px; }
  .stroke-lilac { stroke: ${LILAC}; }
  .stroke-gold { stroke: ${GOLD}; }
  .stroke-white { stroke: #fff; }
  /* The words keep to the left so they never run over the lines. */
  main {
    position: absolute; top: 0; left: 0; width: ${width - COURT_WIDTH}px; height: ${height}px;
    padding: 0 28px 0 72px;
    display: flex; flex-direction: column; justify-content: center;
  }
  /* Large enough to read when the picture is shown 300px wide. */
  h1 {
    font-weight: 800; font-stretch: 112%; letter-spacing: -0.02em;
    font-size: 116px; line-height: 1.04; text-wrap: balance;
  }
  .lead { margin-top: 30px; font-size: 46px; line-height: 1.15; font-weight: 700; color: ${GOLD}; text-wrap: balance; }
  .note { margin-top: 16px; font-size: 40px; line-height: 1.2; text-wrap: balance; }
</style>
</head>
<body>
  ${courtLines}
  <main>
    <h1>${escapeHtml(heading)}</h1>
    ${lead ? `<p class="lead">${escapeHtml(lead)}</p>` : ''}
    ${note ? `<p class="note">${escapeHtml(note)}</p>` : ''}
  </main>
</body>
</html>`;

/**
 * Makes the heading smaller until no word is wider than the column and all
 * the words fit the height, so a long name still fits.
 */
const shrinkToFit = () => {
  const main = document.querySelector('main');
  const heading = document.querySelector('h1');
  // At least 56px of blue above and below the words.
  const wordsHeight = () =>
    main.lastElementChild.getBoundingClientRect().bottom -
    heading.getBoundingClientRect().top;
  const fits = () =>
    heading.scrollWidth <= heading.clientWidth &&
    wordsHeight() <= main.clientHeight - 2 * 56;
  let size = parseFloat(getComputedStyle(heading).fontSize);
  while (!fits() && size > 40) {
    size -= 2;
    heading.style.fontSize = `${size}px`;
  }
  return fits();
};

// Vite loads the site's own TypeScript, so the pictures use the same content
// rules, words and court lines as the pages.
const server = await startSiteLoader();
let browser;

try {
  const { settings, clubs, conferences } = await server.ssrLoadModule(
    '/src/lib/content/index.ts'
  );
  const { SHARE_IMAGE_SIZE, shareImagePath, shareImageText } =
    await server.ssrLoadModule('/src/lib/share-images.ts');
  const { default: CourtLines } = await server.ssrLoadModule(
    '/src/components/CourtLines.tsx'
  );
  const courtLines = renderToStaticMarkup(createElement(CourtLines));

  browser = await chromium.launch().catch((cause) => {
    throw new Error(
      `The browser that draws the pictures did not start. It may not be installed: run "npx playwright install chromium", then "npm run og" again. If that does not help, this is what went wrong:\n${cause.message}`,
      { cause }
    );
  });
  const page = await browser.newPage({
    viewport: SHARE_IMAGE_SIZE,
    deviceScaleFactor: 1,
  });

  const record = {};
  const pictures = [
    { key: 'general', year: undefined, event: undefined },
    ...conferences.map(({ event }) => ({
      key: String(event.year),
      year: event.year,
      event,
    })),
  ];

  for (const { key, year, event } of pictures) {
    const text = shareImageText(settings, clubs.length, event);
    const file = path.join(PUBLIC, shareImagePath(year));

    await page.setContent(pageFor(text, courtLines, SHARE_IMAGE_SIZE), {
      waitUntil: 'networkidle',
    });
    const fontLoaded = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].some(
        (font) => font.family.includes('Archivo') && font.status === 'loaded'
      );
    });
    if (!fontLoaded) {
      throw new Error(
        'The Archivo font did not load from Google Fonts. Check the internet connection and run "npm run og" again.'
      );
    }
    if (!(await page.evaluate(shrinkToFit))) {
      throw new Error(
        `The words for ${file} do not fit on the picture: "${text.heading}". Ask a developer to look at scripts/og.mjs.`
      );
    }

    // A few flat colours, so a palette makes the file several times smaller.
    const png = await sharp(await page.screenshot({ type: 'png' }))
      .png({ palette: true, compressionLevel: 9 })
      .toBuffer();
    const size = `${Math.round(png.length / 1000)} KB`;
    // The limit `npm run check:images` holds every image to.
    if (png.length > SIZE_LIMIT_BYTES) {
      throw new Error(
        `${file} would be ${size}, over the 500 KB limit for images. Ask a developer to look at scripts/og.mjs.`
      );
    }
    if (png.length > WARN_BYTES) {
      console.warn(`Warning: ${file} is ${size}. Under 300 KB is better.`);
    }

    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, png);
    record[key] = text;
    console.log(`made ${file} (${size}): ${Object.values(text).join(' / ')}`);
  }

  // The words each picture was made with. The build compares them with the
  // content to tell when a picture is out of date.
  await writeFile(RECORD, `${JSON.stringify(record, null, 2)}\n`);
  console.log(
    `Share images: ${pictures.length} made. Commit them with ${RECORD}.`
  );
} catch (error) {
  console.error(
    error?.name === 'ContentError'
      ? `\n${error.message}\n`
      : `\n${error.stack ?? error}\n`
  );
  process.exitCode = 1;
} finally {
  await browser?.close();
  await server.close();
}
