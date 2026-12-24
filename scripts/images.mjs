// Makes the small web copies of every image in originals/ and saves them in
// public/img/. Run it after adding, replacing or removing an original:
//   npm run images
// Every image is converted on every run (about 15 seconds), and a file in
// public/img/ is only rewritten when its picture really changed.
import path from 'node:path';
import {
  LOGO_FILES,
  SITE_LOGO,
  copyImage,
  findOrphans,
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
  note(
    await processSiteLogo(path.join(ORIGINALS, SITE_LOGO), siteLogo),
    Object.values(siteLogo).join(', ')
  );

  console.log(
    `Images: ${count.made} made, ${count.replaced} replaced, ${count.unchanged} unchanged.`
  );

  for (const orphan of await findOrphans(plan, PUBLISHED)) {
    console.warn(
      `Warning: ${orphan} has no original in ${ORIGINALS}/ any more. Delete it if the site no longer uses it.`
    );
  }
} catch (error) {
  console.error(`\n${error.message}\n`);
  process.exitCode = 1;
}
