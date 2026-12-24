import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  stat,
  utimes,
  writeFile,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  findOrphans,
  findOversized,
  oversizedMessage,
  planImages,
  processImage,
  processSiteLogo,
} from '../../scripts/lib/image-rules.mjs';

const RED = { r: 255, g: 0, b: 0 };
const BLUE = { r: 0, g: 0, b: 255 };

let tmp: string;
const inTmp = (...parts: string[]) => path.join(tmp, ...parts);

const flat = (
  width: number,
  height: number,
  background: { r: number; g: number; b: number; alpha?: number } = RED
) =>
  sharp({
    create: {
      width,
      height,
      channels: background.alpha === undefined ? 3 : 4,
      background,
    },
  });

/** A file with nothing useful in it: only its name and place matter. */
const touch = async (file: string) => {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, 'x');
};

/** The [r, g, b, a] values of one pixel. */
const pixelAt = async (file: string, x: number, y: number) => {
  const { data, info } = await sharp(file)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const start = (y * info.width + x) * info.channels;
  return [...data.subarray(start, start + 4)];
};

/** What a failed step tells the student, or 'no error' if it worked. */
const messageFrom = (step: Promise<unknown>) =>
  step.then(
    () => 'no error',
    (error: Error) => error.message
  );

beforeAll(async () => {
  tmp = await mkdtemp(path.join(os.tmpdir(), 'ousac-images-'));
});

afterAll(async () => {
  await rm(tmp, { recursive: true, force: true });
});

describe('processImage', () => {
  it('shrinks a 4000×6000 headshot to WebP 800px wide without cropping', async () => {
    const input = inTmp('big.jpg');
    const output = inTmp('big.webp');
    await flat(4000, 6000).jpeg().toFile(input);

    await processImage(input, output, 'headshot');

    const meta = await sharp(output).metadata();
    expect(meta.format).toBe('webp');
    expect(meta.width).toBe(800);
    expect(meta.height).toBe(1200);
  });

  it('gives a landscape headshot 800px of height, so a tall card stays sharp', async () => {
    const input = inTmp('landscape.jpg');
    const output = inTmp('landscape.webp');
    await flat(6000, 4000).jpeg().toFile(input);

    await processImage(input, output, 'headshot');

    const meta = await sharp(output).metadata();
    expect([meta.width, meta.height]).toEqual([1200, 800]);
  });

  it('does not enlarge a small landscape headshot', async () => {
    const input = inTmp('small-landscape.jpg');
    const output = inTmp('small-landscape.webp');
    await flat(700, 500).jpeg().toFile(input);

    await processImage(input, output, 'headshot');

    const meta = await sharp(output).metadata();
    expect([meta.width, meta.height]).toEqual([700, 500]);
  });

  it('uses 1600px for photos and 480px for logos', async () => {
    const input = inTmp('wide.png');
    await flat(3000, 1500).png().toFile(input);

    await processImage(input, inTmp('wide-photo.webp'), 'photo');
    await processImage(input, inTmp('wide-logo.webp'), 'logo');

    expect((await sharp(inTmp('wide-photo.webp')).metadata()).width).toBe(1600);
    expect((await sharp(inTmp('wide-logo.webp')).metadata()).width).toBe(480);
  });

  it('turns a sideways phone photo upright and removes its EXIF data', async () => {
    // Stored 300 wide with red on the left. Orientation 6 means "turn a
    // quarter clockwise to view", which puts the red half on top.
    const left = await flat(150, 200, RED).png().toBuffer();
    const input = inTmp('sideways.jpg');
    const output = inTmp('sideways.webp');
    await flat(300, 200, BLUE)
      .composite([{ input: left, left: 0, top: 0 }])
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toFile(input);
    expect((await sharp(input).metadata()).orientation).toBe(6);

    await processImage(input, output, 'photo');

    const meta = await sharp(output).metadata();
    expect([meta.width, meta.height]).toEqual([200, 300]);
    expect(meta.orientation).toBeUndefined();
    expect(meta.exif).toBeUndefined();
    const [topRed, , topBlue] = await pixelAt(output, 100, 40);
    const [bottomRed, , bottomBlue] = await pixelAt(output, 100, 260);
    expect(topRed).toBeGreaterThan(200);
    expect(topBlue).toBeLessThan(60);
    expect(bottomBlue).toBeGreaterThan(200);
    expect(bottomRed).toBeLessThan(60);
  });

  it('removes GPS location and other hidden details', async () => {
    const input = inTmp('located.jpg');
    const output = inTmp('located.webp');
    await flat(400, 400)
      .withExif({
        IFD0: { Artist: 'Someone Private' },
        IFD3: {
          GPSLatitudeRef: 'N',
          GPSLatitude: '43/1 39/1 42/1',
          GPSLongitudeRef: 'W',
          GPSLongitude: '79/1 23/1 42/1',
        },
      })
      .withIccProfile('p3')
      .withXmp(
        '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"/></x:xmpmeta>'
      )
      .jpeg()
      .toFile(input);
    const before = await sharp(input).metadata();
    expect(before.exif?.includes('Someone Private')).toBe(true);
    expect(before.xmp).toBeDefined();
    expect(before.icc).toBeDefined();

    await processImage(input, output, 'headshot');

    const after = await sharp(output).metadata();
    expect(after.exif).toBeUndefined();
    expect(after.xmp).toBeUndefined();
    expect(after.iptc).toBeUndefined();
    expect(after.icc).toBeUndefined();
    expect((await readFile(output)).includes('Someone Private')).toBe(false);
  });

  it('keeps a see-through logo see-through', async () => {
    const input = inTmp('logo.png');
    const output = inTmp('logo.webp');
    const badge = await flat(100, 100, RED).png().toBuffer();
    await flat(600, 300, { r: 0, g: 0, b: 0, alpha: 0 })
      .composite([{ input: badge, left: 250, top: 100 }])
      .png()
      .toFile(input);

    await processImage(input, output, 'logo');

    const meta = await sharp(output).metadata();
    expect(meta.hasAlpha).toBe(true);
    expect(meta.width).toBe(480);
    expect((await pixelAt(output, 5, 5))[3]).toBe(0);
    expect((await pixelAt(output, 240, 120))[3]).toBe(255);
  });

  it('names the file when it cannot be read, and leaves nothing behind', async () => {
    const input = inTmp('broken.jpg');
    const output = inTmp('broken.webp');
    await writeFile(input, 'not a picture');

    await expect(processImage(input, output, 'photo')).rejects.toThrow(
      /broken\.jpg/
    );
    await expect(readFile(output)).rejects.toThrow();
  });

  it('says made, then unchanged, and leaves an unchanged file alone', async () => {
    const input = inTmp('steady.jpg');
    const output = inTmp('steady.webp');
    await flat(400, 400).jpeg().toFile(input);

    expect(await processImage(input, output, 'photo')).toBe('made');
    const longAgo = new Date(2020, 0, 1);
    await utimes(output, longAgo, longAgo);

    expect(await processImage(input, output, 'photo')).toBe('unchanged');
    expect((await stat(output)).mtime).toEqual(longAgo);
  });

  it('replaces the output when a photo is swapped for an older file', async () => {
    const input = inTmp('swapped.jpg');
    const output = inTmp('swapped.webp');
    await flat(400, 400, RED).jpeg().toFile(input);
    await processImage(input, output, 'headshot');

    // The new picture was taken years ago, so its date is older than the
    // output's. It must still be published.
    await flat(400, 400, BLUE).jpeg().toFile(input);
    const yearsAgo = new Date(2019, 5, 1);
    await utimes(input, yearsAgo, yearsAgo);

    expect(await processImage(input, output, 'headshot')).toBe('replaced');
    const [red, , blue] = await pixelAt(output, 200, 200);
    expect(blue).toBeGreaterThan(200);
    expect(red).toBeLessThan(60);
  });

  describe('a picture too busy to fit at normal quality', () => {
    const input = () => inTmp('busy.png');
    let atNormal: number;
    let atLowest: number;

    beforeAll(async () => {
      const busy = sharp({
        create: {
          width: 800,
          height: 800,
          channels: 3,
          background: RED,
          noise: { type: 'gaussian', mean: 128, sigma: 60 },
        },
      });
      await busy.png().toFile(input());
      atNormal = (await sharp(input()).webp({ quality: 78 }).toBuffer()).length;
      atLowest = (await sharp(input()).webp({ quality: 50 }).toBuffer()).length;
      expect(atLowest).toBeLessThan(atNormal * 0.9);
    });

    it('lowers the quality until the file fits', async () => {
      const output = inTmp('busy.webp');
      const limitBytes = Math.round((atNormal + atLowest) / 2);

      await processImage(input(), output, 'photo', { limitBytes });

      const { size } = await stat(output);
      expect(size).toBeLessThanOrEqual(limitBytes);
      expect(size).toBeGreaterThanOrEqual(atLowest);
    });

    it('keeps normal quality when the file already fits', async () => {
      const output = inTmp('busy-roomy.webp');

      await processImage(input(), output, 'photo', {
        limitBytes: atNormal + 1000,
      });

      expect((await stat(output)).size).toBe(atNormal);
    });

    it('stops, names the original and suggests another photo when nothing fits', async () => {
      const output = inTmp('busy-never.webp');
      const attempt = processImage(input(), output, 'photo', {
        limitBytes: Math.round(atLowest / 2),
      });

      await expect(attempt).rejects.toThrow(/busy\.png/);
      await expect(attempt).rejects.toThrow(/smaller or simpler photo/);
      await expect(readFile(output)).rejects.toThrow();
    });
  });

  describe('an iPhone HEIC photo', () => {
    // The first bytes of a HEIC file. The rest does not matter here.
    const heic = Buffer.concat([
      Buffer.from([0, 0, 0, 0x18]),
      Buffer.from('ftypheic'),
      Buffer.from([0, 0, 0, 0]),
      Buffer.from('mif1heic'),
      Buffer.alloc(200),
    ]);

    it.each(['IMG_0001.heic', 'renamed.jpg'])(
      'explains in plain words what to do with %s',
      async (name) => {
        const input = inTmp(name);
        await writeFile(input, heic);

        const message = await messageFrom(
          processImage(input, inTmp(`${name}.webp`), 'headshot')
        );

        const [plain, ...detail] = message.split('\n');
        expect(plain).toContain(name);
        expect(plain).toContain('open it in Preview and export it as JPG');
        expect(plain).toContain('Windows');
        expect(plain).not.toMatch(/heif|libvips|sharp|bad seek/i);
        expect(detail.join('\n')).toMatch(/HEIC/);
        expect(message.split('\n').length).toBeLessThanOrEqual(2);
      }
    );
  });

  it('keeps a decoder error to one line', async () => {
    const input = inTmp('cut-short.png');
    const whole = await flat(600, 600).png().toBuffer();
    await writeFile(input, whole.subarray(0, 60));

    const message = await messageFrom(
      processImage(input, inTmp('cut-short.webp'), 'photo')
    );

    expect(message).toContain('cut-short.png');
    expect(message.split('\n')).toHaveLength(1);
  });
});

describe('processSiteLogo', () => {
  const input = () => inTmp('site-logo.png');

  // A blue badge with empty space all round it, like the real original.
  beforeAll(async () => {
    const badge = await flat(600, 600, BLUE).png().toBuffer();
    await flat(1080, 1350, { r: 0, g: 0, b: 0, alpha: 0 })
      .composite([{ input: badge, left: 240, top: 375 }])
      .png()
      .toFile(input());
  });

  it('trims the empty space round the badge and makes the logo in two sizes and a 192px icon', async () => {
    const logo = inTmp('site-logo.webp');
    const headerLogo = inTmp('site-logo-header.webp');
    const icon = inTmp('site-icon.png');

    await processSiteLogo(input(), { logo, headerLogo, icon });

    const logoMeta = await sharp(logo).metadata();
    expect(logoMeta.format).toBe('webp');
    expect([logoMeta.width, logoMeta.height]).toEqual([480, 480]);
    expect((await pixelAt(logo, 2, 240))[2]).toBeGreaterThan(200);
    // Twice the size the header shows it at, for sharp screens.
    const headerMeta = await sharp(headerLogo).metadata();
    expect(headerMeta.format).toBe('webp');
    expect([headerMeta.width, headerMeta.height]).toEqual([96, 96]);
    const iconMeta = await sharp(icon).metadata();
    expect(iconMeta.format).toBe('png');
    expect([iconMeta.width, iconMeta.height]).toEqual([192, 192]);
  });

  it('makes a 180px iPhone icon on white, as iOS turns see-through corners black', async () => {
    const appleIcon = inTmp('apple-icon.png');

    await processSiteLogo(input(), {
      logo: inTmp('site-logo.webp'),
      headerLogo: inTmp('site-logo-header.webp'),
      icon: inTmp('site-icon.png'),
      appleIcon,
    });

    const meta = await sharp(appleIcon).metadata();
    expect(meta.format).toBe('png');
    expect([meta.width, meta.height]).toEqual([180, 180]);
    // White at the edge, the badge in the middle, nothing see-through.
    expect(await pixelAt(appleIcon, 1, 1)).toEqual([255, 255, 255, 255]);
    expect((await pixelAt(appleIcon, 90, 90))[2]).toBeGreaterThan(200);
  });

  it('says where to get the logo when its original is missing', async () => {
    const attempt = processSiteLogo(inTmp('no-such-logo.png'), {
      logo: inTmp('x.webp'),
      headerLogo: inTmp('y.webp'),
      icon: inTmp('x.png'),
    });

    await expect(attempt).rejects.toThrow(/no-such-logo\.png/);
    await expect(attempt).rejects.toThrow(/shared OUSAC Drive/);
  });
});

describe('planImages', () => {
  const originals = () => inTmp('plan', 'originals');
  const published = () => inTmp('plan', 'public', 'img');

  beforeAll(async () => {
    await Promise.all(
      [
        'speakers/sam_lee.JPG',
        'archive/2026/room.jpeg',
        'clubs/club.png',
        'sponsors/mark.svg',
        'sponsors/.DS_Store',
        'unused/archive/2025/spare.jpg',
        'README.md',
      ].map((file) => touch(path.join(originals(), file)))
    );
  });

  it('lets the folder decide the kind and names every output .webp', async () => {
    const plan = await planImages(originals(), published());

    expect(plan).toEqual([
      {
        input: path.join(originals(), 'archive/2026/room.jpeg'),
        output: path.join(published(), 'archive/2026/room.webp'),
        kind: 'photo',
      },
      {
        input: path.join(originals(), 'clubs/club.png'),
        output: path.join(published(), 'clubs/club.webp'),
        kind: 'logo',
      },
      {
        input: path.join(originals(), 'speakers/sam_lee.JPG'),
        output: path.join(published(), 'speakers/sam_lee.webp'),
        kind: 'headshot',
      },
      {
        input: path.join(originals(), 'sponsors/mark.svg'),
        output: path.join(published(), 'sponsors/mark.svg'),
        kind: 'copy',
      },
    ]);
  });

  it('stops when two originals would become the same file', async () => {
    const twice = inTmp('twice');
    await touch(path.join(twice, 'sponsors/mark.png'));
    await touch(path.join(twice, 'sponsors/mark.jpg'));

    await expect(planImages(twice, published())).rejects.toThrow(
      /mark\.jpg.*mark\.png|mark\.png.*mark\.jpg/
    );
  });

  it('counts names that differ only by capital letters as the same file', async () => {
    const capitals = inTmp('capitals');
    await touch(path.join(capitals, 'speakers/Sam.png'));
    await touch(path.join(capitals, 'speakers/sam.jpeg'));

    await expect(planImages(capitals, published())).rejects.toThrow(
      /Sam\.png.*sam\.jpeg|sam\.jpeg.*Sam\.png/
    );
  });

  it('says where to get originals/ when the folder is missing', async () => {
    const attempt = planImages(inTmp('no-such-folder'), published());

    await expect(attempt).rejects.toThrow(/no-such-folder/);
    await expect(attempt).rejects.toThrow(/shared OUSAC Drive/);
  });

  it('stops at a file it cannot use, by name', async () => {
    const odd = inTmp('odd');
    await touch(path.join(odd, 'speakers/notes.docx'));

    await expect(planImages(odd, published())).rejects.toThrow(/notes\.docx/);
  });

  it('stops at a folder it does not know', async () => {
    const lost = inTmp('lost');
    await touch(path.join(lost, 'speekers/sam.jpg'));

    await expect(planImages(lost, published())).rejects.toThrow(/speekers/);
  });
});

describe('findOrphans', () => {
  it('lists published images that no original makes any more', async () => {
    const originals = inTmp('orphans', 'originals');
    const published = inTmp('orphans', 'public', 'img');
    await touch(path.join(originals, 'speakers/sam.jpg'));
    await touch(path.join(published, 'speakers/sam.webp'));
    await touch(path.join(published, 'speakers/left_last_year.webp'));
    await touch(path.join(published, 'archive/2024/old.webp'));
    await touch(path.join(published, 'og-image.png'));
    await touch(path.join(published, 'universities/crest.png'));

    const plan = await planImages(originals, published);

    expect(await findOrphans(plan, published)).toEqual([
      path.join(published, 'archive/2024/old.webp'),
      path.join(published, 'speakers/left_last_year.webp'),
    ]);
  });

  it('does not call the only copy unused when just its capital letters differ', async () => {
    const originals = inTmp('renamed', 'originals');
    const published = inTmp('renamed', 'public', 'img');
    await touch(path.join(originals, 'speakers/Sam_Lee.jpg'));
    // A Mac or Windows computer writes over the old file and keeps its name.
    await touch(path.join(published, 'speakers/sam_lee.webp'));

    const plan = await planImages(originals, published);

    expect(await findOrphans(plan, published)).toEqual([]);
  });

  it('finds none when public/img/ has no such folders yet', async () => {
    expect(await findOrphans([], inTmp('nothing-published'))).toEqual([]);
  });
});

describe('findOversized', () => {
  it('returns a 600 KB image and ignores a 100 KB one', async () => {
    const dir = inTmp('sizes');
    await mkdir(path.join(dir, 'img'), { recursive: true });
    await writeFile(path.join(dir, 'img', 'heavy.jpg'), Buffer.alloc(600_000));
    await writeFile(path.join(dir, 'img', 'light.jpg'), Buffer.alloc(100_000));
    await writeFile(path.join(dir, 'exact.png'), Buffer.alloc(500_000));
    await writeFile(path.join(dir, 'program.pdf'), Buffer.alloc(700_000));

    expect(await findOversized(dir, 500_000)).toEqual([
      { path: path.join(dir, 'img', 'heavy.jpg'), bytes: 600_000 },
    ]);
  });

  it('also catches phone and scanner formats', async () => {
    const dir = inTmp('formats');
    const names = ['a.HEIC', 'b.heif', 'c.bmp', 'd.tiff', 'e.gif', 'f.svg'];
    await mkdir(dir, { recursive: true });
    await Promise.all(
      names.map((name) =>
        writeFile(path.join(dir, name), Buffer.alloc(600_000))
      )
    );

    const found = await findOversized(dir, 500_000);

    expect(found.map((image) => path.basename(image.path))).toEqual(names);
  });
});

describe('oversizedMessage', () => {
  const RUN = 'run "npm run images"';

  it('says the size and how to fix it', () => {
    expect(oversizedMessage('public/img/x.jpg', 2_100_000)).toBe(
      'public/img/x.jpg is 2.1 MB. Move it to the folder in originals/ that fits (speakers, archive, clubs, sponsors) and run "npm run images".'
    );
    expect(oversizedMessage('public/img/y.png', 600_000)).toBe(
      'public/img/y.png is 600 KB. Move it to the folder in originals/ that fits (speakers, archive, clubs, sponsors) and run "npm run images".'
    );
  });

  it('names the folder in originals/ that matches', () => {
    expect(oversizedMessage('public/img/speakers/sam.jpg', 600_000)).toBe(
      'public/img/speakers/sam.jpg is 600 KB. Move it to originals/speakers/ and run "npm run images".'
    );
    expect(
      oversizedMessage('public/img/archive/2027/room.png', 600_000)
    ).toContain('Move it to originals/archive/2027/ and');
  });

  it('does not send a made file back to originals/', () => {
    const message = oversizedMessage(
      'public/img/speakers/sam_lee.webp',
      600_000,
      ['speakers/Sam_Lee.JPG', 'speakers/other.jpg']
    );

    expect(message).toContain('made from originals/speakers/Sam_Lee.JPG');
    expect(message).toContain(RUN);
    expect(message).not.toContain('Move it');
  });

  it('says to delete a copy whose original is already kept', () => {
    const message = oversizedMessage('public/img/speakers/sam.jpg', 600_000, [
      'speakers/sam.jpg',
    ]);

    expect(message).toContain('originals/speakers/sam.jpg already exists');
    expect(message).toContain('Delete this copy');
    expect(message).toContain('/img/speakers/sam.webp');
    expect(message).not.toContain('Move it');
  });

  it.each([
    {
      copy: 'public/img/speakers/sam_lee.jpg',
      original: 'speakers/Sam_Lee.JPG',
      made: '/img/speakers/Sam_Lee.webp',
    },
    {
      copy: 'public/img/sponsors/mark.png',
      original: 'sponsors/mark.svg',
      made: '/img/sponsors/mark.svg',
    },
    {
      copy: 'public/img/sponsors/mark.webp',
      original: 'sponsors/mark.svg',
      made: '/img/sponsors/mark.svg',
    },
    {
      copy: 'public/img/ousac_logo.png',
      original: 'ousac_logo.png',
      made: '/img/ousac-logo.webp',
    },
  ])('for $copy, names the file made from $original', (example) => {
    const message = oversizedMessage(example.copy, 600_000, [example.original]);

    expect(message).toContain(`originals/${example.original} already exists`);
    expect(message).toContain(`makes ${example.made}.`);
    expect(message).toContain('Delete this copy');
  });

  it.each(['ousac-logo.webp', 'ousac-logo-header.webp'])(
    'says to make %s again, as it has its own original',
    (name) => {
      const message = oversizedMessage(`public/img/${name}`, 600_000, [
        'ousac_logo.png',
      ]);

      expect(message).toContain('made from originals/ousac_logo.png');
      expect(message).toContain(RUN);
      expect(message).not.toContain('Move it');
    }
  );

  it('does not suggest moving a GIF, which the script cannot shrink', () => {
    const message = oversizedMessage(
      'public/img/archive/2027/clip.gif',
      600_000
    );

    expect(message).toContain('cannot shrink GIF');
    expect(message).toContain('JPG or PNG');
    expect(message).toContain('originals/archive/2027/');
    expect(message).not.toContain('Move it');
  });

  it('does not suggest moving an SVG, which is published as it is', () => {
    const message = oversizedMessage('public/img/sponsors/mark.svg', 600_000, [
      'sponsors/mark.svg',
    ]);

    expect(message).toContain('SVG files are published as they are');
    expect(message).toContain('originals/sponsors/');
    expect(message).not.toContain('Move it');
  });

  it.each(['photo.heic', 'photo.HEIF'])(
    'says how to turn %s into a JPG first',
    (name) => {
      const message = oversizedMessage(`public/img/speakers/${name}`, 600_000);

      expect(message).toContain('open it in Preview and export it as JPG');
      expect(message).toContain('Windows');
      expect(message).toContain('originals/speakers/');
      expect(message).toContain(RUN);
    }
  );

  it('says to save a BMP as JPG or PNG first', () => {
    const message = oversizedMessage('public/img/clubs/crest.bmp', 600_000);

    expect(message).toContain('Save it as a JPG or PNG');
    expect(message).toContain('originals/clubs/');
  });

  it('treats a TIFF like any photo the script can convert', () => {
    expect(oversizedMessage('public/img/archive/2027/scan.tiff', 600_000)).toBe(
      'public/img/archive/2027/scan.tiff is 600 KB. Move it to originals/archive/2027/ and run "npm run images".'
    );
  });
});
