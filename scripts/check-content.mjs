// Checks everything in content/, and the share images made from it, and
// prints any mistakes in plain words. Files the site does not show, and share
// images that are out of date, are only warnings.
// Runs before every build (`npm run build`), or on its own:
//   npm run check-content
import { describeContentError } from './lib/content-error.mjs';
import { startSiteLoader } from './lib/load-site.mjs';

// Vite loads the TypeScript content files without type-checking them, so a
// mistake reaches the content rules and gets a readable message.
const server = await startSiteLoader();

try {
  const { unusedContent } = await server.ssrLoadModule(
    '/src/lib/content/index.ts'
  );
  // Also checks the share images. Only a missing general one stops here.
  const { shareImages } = await server.ssrLoadModule('/src/lib/metadata.ts');
  console.log('Content checked: no problems found.');
  const warnings = [...unusedContent(), ...shareImages.warnings];
  for (const warning of warnings) {
    console.warn(`\nWarning: ${warning}`);
    // On GitHub this also shows the warning at the top of the run.
    if (process.env.GITHUB_ACTIONS) console.log(`::warning::${warning}`);
  }
  if (warnings.length > 0) console.warn('');
} catch (error) {
  console.error(describeContentError(error, process.cwd()));
  process.exitCode = 1;
} finally {
  await server.close();
}
