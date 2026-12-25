import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { imageSize, logoSize } from '@/lib/image-size';

const whole = (width: number, height: number) => ({
  width,
  height,
  content: { width, height },
});
const area = (size: { width: number; height: number }) =>
  size.width * size.height;

describe('logoSize', () => {
  it('shows a square logo at 96px', () => {
    expect(logoSize(whole(480, 480))).toEqual({ width: 96, height: 96 });
  });

  it('caps a very wide logo at 190px and keeps its shape', () => {
    expect(logoSize(whole(480, 60))).toEqual({ width: 190, height: 24 });
  });

  it('gives tall and wide logos about the same area', () => {
    const tall = logoSize(whole(480, 539));
    const wide = logoSize(whole(480, 396));
    expect(tall.height).toBeGreaterThan(tall.width);
    expect(wide.width).toBeGreaterThan(wide.height);
    for (const size of [tall, wide]) {
      expect(area(size)).toBeGreaterThan(96 * 96 * 0.95);
      expect(area(size)).toBeLessThan(96 * 96 * 1.05);
    }
  });

  it("counts a dark tile's padding as part of the logo", () => {
    // 72 + 12 on each side = a 96px tile, the same as a plain square logo.
    expect(logoSize(whole(480, 480), 12)).toEqual({ width: 72, height: 72 });
    const wide = logoSize(whole(480, 60), 12);
    expect(wide.width + 24).toBeLessThanOrEqual(190);
  });

  it('ignores blank margins inside the file', () => {
    // The artwork fills half of each side, so the file is shown twice as big.
    const size = logoSize({
      width: 480,
      height: 480,
      content: { width: 240, height: 240 },
    });
    expect(size).toEqual({ width: 192, height: 192 });
  });
});

describe('imageSize', () => {
  // Pictures made here, as the real logos come and go with the sponsors.
  let project: string;

  beforeAll(async () => {
    project = await mkdtemp(path.join(os.tmpdir(), 'ousac-size-'));
    const folder = path.join(project, 'public/img');
    await mkdir(folder, { recursive: true });
    const blue = { r: 0, g: 74, b: 173 };
    const flat = (width: number, height: number) =>
      sharp({ create: { width, height, channels: 3, background: blue } });

    await flat(480, 60).webp().toFile(path.join(folder, 'wide.webp'));
    await flat(200, 100)
      .extend({
        top: 190,
        bottom: 190,
        left: 140,
        right: 140,
        background: '#fff',
      })
      .webp({ lossless: true })
      .toFile(path.join(folder, 'margins.webp'));
    vi.spyOn(process, 'cwd').mockReturnValue(project);
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    await rm(project, { recursive: true, force: true });
  });

  it('reads the real size of a file in public/', async () => {
    expect(await imageSize('/img/wide.webp')).toEqual({
      width: 480,
      height: 60,
      content: { width: 480, height: 60 },
    });
  });

  it('measures the artwork inside blank margins', async () => {
    expect(await imageSize('/img/margins.webp')).toEqual({
      width: 480,
      height: 480,
      content: { width: 200, height: 100 },
    });
  });

  it('names the file when it cannot be read', async () => {
    await expect(imageSize('/img/missing.webp')).rejects.toThrow(
      /\/img\/missing\.webp/
    );
  });
});
