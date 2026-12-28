// Fails if any image in public/ is too heavy for the site or is not a picture
// at all, and says how to fix it. Run it with:
//   npm run check:images
import path from 'node:path';
import {
  SIZE_LIMIT_BYTES,
  findOversized,
  findUnreadable,
  filesIn,
  oversizedMessage,
  unreadableMessage,
} from './lib/image-rules.mjs';

// The messages use forward slashes on every computer.
const withSlashes = (file) => file.split(path.sep).join('/');

const oversized = await findOversized('public', SIZE_LIMIT_BYTES);
const unreadable = (await findUnreadable('public')).filter(
  // One message for each file is enough.
  (file) => !oversized.some((image) => image.path === file)
);

if (oversized.length === 0 && unreadable.length === 0) {
  console.log('Images checked: all can be read and none is over 500 KB.');
} else {
  const originals = (await filesIn('originals')).map(withSlashes);
  for (const image of oversized) {
    console.error(
      oversizedMessage(withSlashes(image.path), image.bytes, originals)
    );
  }
  for (const file of unreadable) {
    console.error(unreadableMessage(withSlashes(file)));
  }
  process.exitCode = 1;
}
