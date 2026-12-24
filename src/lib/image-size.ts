// Reads an image's real size while the site is being built, so pages can
// reserve the right space for it. Server code only: it reads files.
import 'server-only';

import path from 'node:path';
import sharp from 'sharp';

type Size = { width: number; height: number };
/** A file's size, and the size of the artwork inside any blank margins. */
type ImageSize = Size & { content: Size };

/** `publicPath` is written from the site root, like /img/sponsors/name.webp. */
export async function imageSize(publicPath: string): Promise<ImageSize> {
  const file = path.join(process.cwd(), 'public', publicPath);
  try {
    const { width, height } = await sharp(file).metadata();
    // Cutting off the blank edges tells us how big the artwork itself is.
    const { info } = await sharp(file)
      .trim()
      .toBuffer({ resolveWithObject: true });
    return {
      width,
      height,
      content: { width: info.width, height: info.height },
    };
  } catch (error) {
    throw new Error(
      `Could not read the image ${publicPath} (looked in public${publicPath}).`,
      { cause: error }
    );
  }
}

const LOGO_AREA = 96 * 96;
const LOGO_MAX_WIDTH = 190;

/**
 * The size to draw a logo file at so that logos of any shape look equally
 * important: what you see of each covers about the same area, and very wide
 * ones are capped. "What you see" is the artwork without blank margins, plus
 * `padding` pixels on every side when the logo sits on a tile.
 */
export function logoSize(image: ImageSize, padding = 0): Size {
  const { content } = image;
  const ratio = content.width / content.height;
  const pad = padding * 2;

  // Solve (ratio * h + pad) * (h + pad) = LOGO_AREA for the artwork height h.
  const b = pad * (ratio + 1);
  const c = pad * pad - LOGO_AREA;
  const artHeight = (-b + Math.sqrt(b * b - 4 * ratio * c)) / (2 * ratio);
  const artWidth = Math.min(LOGO_MAX_WIDTH - pad, artHeight * ratio);

  const scale = artWidth / content.width;
  return {
    width: Math.round(image.width * scale),
    height: Math.round(image.height * scale),
  };
}
