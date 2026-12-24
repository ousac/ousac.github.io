// Makes the small web copies of every image in originals/ and saves them in
// public/img/. That folder is only on your own computer: put in it just the
// pictures you want to add or replace. Then run:
//   npm run images
// Pictures that are already in public/img/ stay as they are.
import { existsSync } from 'node:fs';
import path from 'node:path';
import {
  LOGO_FILES,
  SITE_LOGO,
  copyImage,
  planImages,
  processImage,
  processSiteLogo,
} from './lib/image-rules.mjs';

const ORIGINALS = 'originals';
const PUBLISHED = path.join('public', 'img');
const siteLogo = {
  logo: path.join(PUBLISHED, LOGO_FILES.logo),
  headerLogo: path.join(PUBLISHED, LOGO_FILES.headerLogo),
  icon: path.join('src', 'app', 'icon.png'),
  appleIcon: path.join('src', 'app', 'apple-icon.png'),
};

const count = { made: 0, replaced: 0, unchanged: 0 };
const note = (outcome, what) => {
  count[outcome] += 1;
  if (outcome !== 'unchanged') console.log(`${outcome} ${what}`);
};

try {
  const plan = await planImages(ORIGINALS, PUBLISHED);

  // One image at a time: some originals are huge, and converting many at once
  // can use up the computer's memory.
  for (const { input, output, kind } of plan) {
    const outcome =
      kind === 'copy'
        ? await copyImage(input, output)
        : await processImage(input, output, kind);
    note(outcome, output);
  }
  const siteLogoOriginal = path.join(ORIGINALS, SITE_LOGO);
  if (existsSync(siteLogoOriginal)) {
    note(
      await processSiteLogo(siteLogoOriginal, siteLogo),
      Object.values(siteLogo).join(', ')
    );
  }

  console.log(
    `Images: ${count.made} made, ${count.replaced} replaced, ${count.unchanged} unchanged.`
  );
} catch (error) {
  console.error(`\n${error.message}\n`);
  process.exitCode = 1;
}
