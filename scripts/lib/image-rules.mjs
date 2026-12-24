// The rules for site images: how large each kind may be, which folder holds
// which kind, and how heavy a published file may get.
// Used by scripts/images.mjs and scripts/check-images.mjs.
import {
  mkdir,
  open,
  readFile,
  readdir,
  stat,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

/** @typedef {'headshot' | 'photo' | 'logo' | 'headerLogo'} ImageKind */
/** @typedef {'made' | 'replaced' | 'unchanged'} Outcome */

// The largest each kind is published, in pixels. Nothing is ever enlarged or
// cropped. Cards crop headshots to a tall shape, so a headshot is sized by its
// shorter side: an upright one ends up 800 wide, a sideways one 800 high.
const RESIZE = {
  headshot: { width: 800, height: 800, fit: 'outside' },
  photo: { width: 1600 },
  logo: { width: 480 },
  // The header shows it 48px wide, so this is sharp on phone screens too.
  headerLogo: { width: 96 },
};

// Normal quality comes first. The lower ones are only for a picture that
// would otherwise be too heavy.
const WEBP_QUALITIES = [78, 71, 64, 57, 50];

/** No image in public/ may be heavier than this (500 KB). */
export const SIZE_LIMIT_BYTES = 500_000;

/** The folder inside originals/ decides the kind. */
const KIND_BY_FOLDER = /** @type {Record<string, ImageKind>} */ ({
  speakers: 'headshot',
  archive: 'photo',
  clubs: 'logo',
  sponsors: 'logo',
});
const FOLDERS = Object.keys(KIND_BY_FOLDER).join(', ');

/** Kept in originals/ but never published. */
const UNUSED_FOLDER = 'unused';

/** Files that sit directly in originals/. The site logo has its own step. */
export const SITE_LOGO = 'ousac_logo.png';
const TOP_LEVEL_FILES = [SITE_LOGO, 'README.md'];
/** What the site logo becomes in public/img/: the large one and the header's. */
export const LOGO_FILES = {
  logo: 'ousac-logo.webp',
  headerLogo: 'ousac-logo-header.webp',
};

const HEIC = ['.heic', '.heif'];
// HEIC is on this list so it reaches processImage, which explains what to do.
const CONVERTED = [
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.avif',
  '.tif',
  '.tiff',
  ...HEIC,
];
const CHECKED_FOR_SIZE = [...CONVERTED, '.gif', '.svg', '.bmp'];

const RUN = 'run "npm run images"';
const FROM_DRIVE = 'Download it from the shared OUSAC Drive';
const TO_JPG =
  'open it in Preview and export it as JPG (on Windows, open it in Photos and choose "Save as", type .jpg)';

const extensionOf = (file) => path.extname(file).toLowerCase();
const withoutExtension = (file) => file.slice(0, -path.extname(file).length);

/** The name in public/img/ of the file made from an original. */
const publishedName = (original) => {
  if (original === SITE_LOGO) return LOGO_FILES.logo;
  return extensionOf(original) === '.svg'
    ? original
    : `${withoutExtension(original)}.webp`;
};

const sizeOf = (bytes) =>
  bytes >= 1_000_000
    ? `${(bytes / 1_000_000).toFixed(1)} MB`
    : `${Math.round(bytes / 1000)} KB`;

const isMissing = (error) => error?.code === 'ENOENT';

/** Every file under `dir`, as paths relative to it, in a steady order. */
async function listFiles(dir) {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)))
    .sort();
}

/**
 * The files under `dir`, or [] if the folder is not there.
 * @param {string} dir
 * @returns {Promise<string[]>}
 */
export async function filesIn(dir) {
  return listFiles(dir).catch((error) => {
    if (isMissing(error)) return [];
    throw error;
  });
}

// iPhones save HEIC, and a HEIC file renamed to .jpg is still HEIC, so look
// at the first bytes of the file and not at its name.
async function isHeic(file) {
  const handle = await open(file);
  try {
    const { buffer } = await handle.read(Buffer.alloc(32), 0, 32, 0);
    const start = buffer.toString('latin1');
    return start.slice(4, 8) === 'ftyp' && /hei[cxms]|hev[cxms]/.test(start);
  } finally {
    await handle.close();
  }
}

// Finishes the picture in memory, so a failure never leaves half a file.
// sharp drops hidden details (EXIF, location, colour profile) unless asked to
// keep them.
async function finish(input, picture) {
  try {
    return await picture.toBuffer();
  } catch (error) {
    const [reason] = String(error.message).split('\n');
    throw new Error(`Could not convert ${input}: ${reason}`);
  }
}

// Tries normal quality first and goes lower only while the file is too heavy.
async function asWebp(input, source, kind, limitBytes) {
  const sized = sharp(source)
    .autoOrient()
    .resize({ ...RESIZE[kind], withoutEnlargement: true });

  for (const quality of WEBP_QUALITIES) {
    const data = await finish(input, sized.clone().webp({ quality }));
    if (data.length <= limitBytes) return data;
  }
  throw new Error(
    `${input} is still over ${sizeOf(limitBytes)} as a web image, even at the lowest quality. Use a smaller or simpler photo: very busy or grainy pictures do not shrink well.`
  );
}

// Writes only when the bytes differ, so git shows a change only when a
// picture really changed.
/** @returns {Promise<Outcome>} */
async function publish(output, data) {
  const existing = await readFile(output).catch((error) => {
    if (isMissing(error)) return null;
    throw error;
  });
  if (existing?.equals(data)) return 'unchanged';

  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, data);
  return existing ? 'replaced' : 'made';
}

/**
 * Shrinks one image to the size for its kind and saves it as WebP. Turns
 * phone photos upright and leaves out hidden details such as location. Never
 * crops and never enlarges. Always converts, whatever the dates on the files,
 * and says whether the published file changed.
 * @param {string} input
 * @param {string} output
 * @param {ImageKind} kind
 * @param {{ limitBytes?: number }} [options]
 * @returns {Promise<Outcome>}
 */
export async function processImage(
  input,
  output,
  kind,
  { limitBytes = SIZE_LIMIT_BYTES } = {}
) {
  if (await isHeic(input)) {
    throw new Error(
      `${input} is an iPhone photo in HEIC format, which the image script cannot read. On a Mac, ${TO_JPG}. Put the JPG in the same folder, delete the HEIC file, and ${RUN} again.\n(Technical detail: HEIC pictures use the HEVC codec, which the sharp library does not decode.)`
    );
  }
  return publish(output, await asWebp(input, input, kind, limitBytes));
}

/**
 * Publishes a file exactly as it is. Used for SVG logos.
 * @param {string} input
 * @param {string} output
 * @returns {Promise<Outcome>}
 */
export async function copyImage(input, output) {
  return publish(output, await readFile(input));
}

/**
 * Cuts the empty space from round the OUSAC badge, then saves it as the site
 * logo search engines read (WebP), the small one in the header (WebP), the
 * square 192px browser icon (PNG) and, when asked, the 180px icon an iPhone
 * shows on its home screen (PNG).
 * @param {string} input
 * @param {{ logo: string; headerLogo: string; icon: string; appleIcon?: string }} outputs
 * @returns {Promise<Outcome>}
 */
export async function processSiteLogo(input, outputs) {
  await stat(input).catch((error) => {
    if (!isMissing(error)) throw error;
    throw new Error(
      `The site logo ${input} is missing. ${FROM_DRIVE}, put it there, and ${RUN} again.`
    );
  });

  const badge = await finish(input, sharp(input).trim().png());
  const clear = { r: 0, g: 0, b: 0, alpha: 0 };
  const icon = sharp(badge)
    .resize(192, 192, { fit: 'contain', background: clear })
    .png({ palette: true }); // a third of the size, same look

  const outcomes = [
    await publish(
      outputs.logo,
      await asWebp(input, badge, 'logo', SIZE_LIMIT_BYTES)
    ),
    await publish(
      outputs.headerLogo,
      await asWebp(input, badge, 'headerLogo', SIZE_LIMIT_BYTES)
    ),
    await publish(outputs.icon, await finish(input, icon)),
  ];
  if (outputs.appleIcon) {
    // iOS paints see-through parts black, so this one is on white, with a
    // little room round the badge because iOS rounds the corners.
    const white = { r: 255, g: 255, b: 255, alpha: 1 };
    // sharp fills in the white before it adds the room, whatever order
    // they are written in, so the room is added in white too.
    const appleIcon = sharp(badge)
      .resize(156, 156, { fit: 'contain', background: white })
      .flatten({ background: white })
      .extend({ top: 12, bottom: 12, left: 12, right: 12, background: white })
      .png({ palette: true });
    outcomes.push(
      await publish(outputs.appleIcon, await finish(input, appleIcon))
    );
  }
  return outcomes.find((outcome) => outcome !== 'unchanged') ?? 'unchanged';
}

/**
 * Lists what `npm run images` has to make: one entry per file in originals/.
 * Stops with a plain message if a file or folder does not fit the rules.
 * @param {string} originalsDir
 * @param {string} publicImgDir
 * @returns {Promise<{ input: string; output: string; kind: ImageKind | 'copy' }[]>}
 */
export async function planImages(originalsDir, publicImgDir) {
  const files = await listFiles(originalsDir).catch((error) => {
    if (!isMissing(error)) throw error;
    throw new Error(
      `There is no ${originalsDir} folder. ${FROM_DRIVE}, put it at the top of the project, and ${RUN} again.`
    );
  });
  const plan = [];
  const sourceOf = new Map();

  for (const file of files) {
    const [folder, ...rest] = file.split(path.sep);
    const input = path.join(originalsDir, file);
    if (rest.length === 0) {
      if (TOP_LEVEL_FILES.includes(file)) continue;
      throw new Error(
        `${input} is not in a folder. Move it into one of: ${FOLDERS}.`
      );
    }
    if (folder === UNUSED_FOLDER) continue;

    const kind = KIND_BY_FOLDER[folder];
    if (!kind) {
      throw new Error(
        `${input} is in a folder the image script does not know ("${folder}"). Use one of: ${FOLDERS}.`
      );
    }

    const extension = extensionOf(file);
    const isSvg = extension === '.svg';
    if (!isSvg && !CONVERTED.includes(extension)) {
      throw new Error(
        `${input} is not an image the script can use. Use a JPG, PNG, WebP or SVG file.`
      );
    }

    const output = path.join(publicImgDir, publishedName(file));
    // The live server tells Sam.webp from sam.webp, but a Mac or Windows
    // computer does not, so one would overwrite the other.
    const clash = sourceOf.get(output.toLowerCase());
    if (clash) {
      throw new Error(
        `${clash} and ${input} would both become ${output}. Rename one of them.`
      );
    }
    sourceOf.set(output.toLowerCase(), input);
    plan.push({ input, output, kind: isSvg ? 'copy' : kind });
  }

  return plan;
}

/**
 * Finds published images that nothing in originals/ makes any more, such as
 * the photo of a speaker whose original was renamed or removed. Names that
 * differ only by capital letters count as the same: after such a rename, a
 * Mac or Windows computer writes over the old file but keeps its old name, so
 * that file is the only copy.
 * @param {{ output: string }[]} plan
 * @param {string} publicImgDir
 * @returns {Promise<string[]>}
 */
export async function findOrphans(plan, publicImgDir) {
  const made = new Set(plan.map((image) => image.output.toLowerCase()));
  const published = await Promise.all(
    Object.keys(KIND_BY_FOLDER).map(async (folder) => {
      const files = await filesIn(path.join(publicImgDir, folder));
      return files.map((file) => path.join(publicImgDir, folder, file));
    })
  );
  return published
    .flat()
    .filter((file) => !made.has(file.toLowerCase()))
    .sort();
}

/**
 * Finds every image under `dir` that is heavier than `limitBytes`.
 * @param {string} dir
 * @param {number} limitBytes
 * @returns {Promise<{ path: string; bytes: number }[]>}
 */
export async function findOversized(dir, limitBytes) {
  const images = (await listFiles(dir)).filter((file) =>
    CHECKED_FOR_SIZE.includes(extensionOf(file))
  );
  const sized = await Promise.all(
    images.map(async (file) => {
      const full = path.join(dir, file);
      return { path: full, bytes: (await stat(full)).size };
    })
  );
  return sized.filter((image) => image.bytes > limitBytes);
}

/**
 * Finds every file that should be a picture and cannot be read as one, such
 * as a web page saved under a picture's name or a file cut off halfway. Looks
 * at everything in `dir`/img/ and at any file elsewhere with a picture's name.
 * @param {string} dir
 * @returns {Promise<string[]>}
 */
export async function findUnreadable(dir) {
  const files = (await listFiles(dir)).filter(
    (file) =>
      file.startsWith(`img${path.sep}`) ||
      CHECKED_FOR_SIZE.includes(extensionOf(file))
  );
  const unreadable = [];
  // One at a time, so many large pictures do not fill the memory.
  for (const file of files) {
    const full = path.join(dir, file);
    // `stats` reads every pixel, so it also notices a file cut off halfway.
    await sharp(full)
      .stats()
      .catch(() => unreadable.push(full));
  }
  return unreadable;
}

/**
 * The line shown for a file that `findUnreadable` found.
 * @param {string} file The path with forward slashes.
 */
export const unreadableMessage = (file) =>
  `${file} cannot be read as a picture. It may be damaged, or another kind of file with a picture's name (an iPhone HEIC photo, a saved web page). Make the small copy again and replace this file: see "Get a photo or logo ready" in DEVELOPMENT.md.`;

/**
 * The line shown for an image that is too heavy. The advice depends on the
 * file, because moving it to originals/ does not help every kind.
 * @param {string} file The path with forward slashes: public/img/speakers/x.jpg
 * @param {number} bytes
 * @param {string[]} [originals] The files in originals/, written from that
 *   folder with forward slashes: speakers/x.jpg
 * @returns {string}
 */
export function oversizedMessage(file, bytes, originals = []) {
  const says = (advice) => `${file} is ${sizeOf(bytes)}. ${advice}`;

  // Where the original belongs: public/img/speakers/x.jpg -> originals/speakers/
  const inImg = file.startsWith('public/img/')
    ? file.slice('public/img/'.length)
    : path.posix.basename(file);
  const folder = path.posix.dirname(inImg);
  const home =
    folder.split('/')[0] in KIND_BY_FOLDER
      ? `originals/${folder}/`
      : `the folder in originals/ that fits (${FOLDERS})`;
  const extension = extensionOf(file);

  const madeFrom = (original) =>
    says(
      `It is made from originals/${original}: ${RUN} to make it again, smaller.`
    );
  if (Object.values(LOGO_FILES).includes(inImg)) return madeFrom(SITE_LOGO);

  if (extension === '.svg') {
    return says(
      `SVG files are published as they are. Ask for a simpler SVG, or save it as a PNG in ${home} and ${RUN}.`
    );
  }
  if (extension === '.gif') {
    return says(
      `The image script cannot shrink GIF files. Use a smaller GIF, or put a JPG or PNG in ${home} instead and ${RUN}.`
    );
  }
  if (HEIC.includes(extension)) {
    return says(
      `Browsers cannot show HEIC photos. On a Mac, ${TO_JPG}. Put the JPG in ${home}, delete this file, and ${RUN}.`
    );
  }
  if (extension === '.bmp') {
    return says(
      `Save it as a JPG or PNG, put that in ${home}, delete this file, and ${RUN}.`
    );
  }

  const name = withoutExtension(inImg).toLowerCase();
  const original = originals.find(
    (kept) => withoutExtension(kept).toLowerCase() === name
  );
  if (original) {
    const made = publishedName(original);
    if (made.toLowerCase() === inImg.toLowerCase()) return madeFrom(original);
    return says(
      `originals/${original} already exists and makes /img/${made}. Delete this copy and use that path on the site.`
    );
  }
  return says(`Move it to ${home} and ${RUN}.`);
}
