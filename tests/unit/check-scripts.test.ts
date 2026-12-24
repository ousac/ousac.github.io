// The two checks students run must stop with an error code when they find a
// mistake: without it GitHub would publish the site. Each runs on a small
// copy of the project with a mistake in it.
import { execFile } from 'node:child_process';
import {
  appendFile,
  cp,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const project = process.cwd();
let copy: string;

beforeEach(async () => {
  copy = await mkdtemp(path.join(os.tmpdir(), 'ousac-check-'));
});
afterEach(async () => {
  await rm(copy, { recursive: true, force: true });
});

/** Runs a script inside the copy: its exit code and everything it printed. */
const run = (script: string, env: Record<string, string> = {}) =>
  new Promise<{ code: unknown; printed: string }>((resolve) => {
    execFile(
      process.execPath,
      [path.join('scripts', script)],
      { cwd: copy, env: { ...process.env, ...env } },
      (error, stdout, stderr) =>
        resolve({ code: error?.code ?? 0, printed: stdout + stderr })
    );
  });

const copyIn = (name: string) =>
  cp(path.join(project, name), path.join(copy, name), { recursive: true });
const link = (name: string) =>
  symlink(path.join(project, name), path.join(copy, name), 'junction');

/** Copies what is needed to load content/. */
async function copyTheSite() {
  for (const name of [
    'content',
    'scripts',
    'src',
    'tests/stubs',
    'vitest.config.mts',
  ]) {
    await copyIn(name);
  }
  await copyIn('public');
  await link('node_modules');
}

describe('npm run check-content', () => {
  beforeEach(copyTheSite);

  it('passes the content as it is', async () => {
    const { code, printed } = await run('check-content.mjs');

    expect(printed).toContain('no problems found');
    expect(code).toBe(0);
  });

  it('fails on a broken rule and says what is wrong', async () => {
    await appendFile(
      path.join(copy, 'content/settings.ts'),
      '\nsettings.email = "nobody";\n'
    );
    const { code, printed } = await run('check-content.mjs');

    expect(printed).toContain('Not an email address.');
    expect(code).toBe(1);
  });

  it('warns about a year that is not used, without failing', async () => {
    await cp(
      path.join(copy, 'content/_template'),
      path.join(copy, 'content/2098'),
      { recursive: true }
    );
    const { code, printed } = await run('check-content.mjs');

    expect(printed).toContain('Warning: content/2098');
    expect(code).toBe(0);
  });
});

describe('npm run og', () => {
  it('fails, says why the browser did not start and how to install it', async () => {
    await copyTheSite();
    const { code, printed } = await run('og.mjs', {
      PLAYWRIGHT_BROWSERS_PATH: path.join(copy, 'no-browsers'),
    });

    expect(printed).toContain('npx playwright install chromium');
    // The reason Playwright gave, which names the file it looked for.
    expect(printed).toContain('no-browsers');
    expect(code).toBe(1);
  });
});

describe('npm run check:images', () => {
  const speakers = () => path.join(copy, 'public/img/speakers');

  beforeEach(async () => {
    await copyIn('scripts');
    await link('node_modules');
    await mkdir(speakers(), { recursive: true });
    await sharp({
      create: { width: 400, height: 400, channels: 3, background: '#004aad' },
    })
      .webp()
      .toFile(path.join(speakers(), 'good.webp'));
  });

  it('passes a small picture', async () => {
    const { code, printed } = await run('check-images.mjs');

    expect(printed).toContain('Images checked');
    expect(code).toBe(0);
  });

  it('fails on a picture that is too heavy', async () => {
    await writeFile(path.join(speakers(), 'heavy.jpg'), Buffer.alloc(600_000));
    const { code, printed } = await run('check-images.mjs');

    expect(printed).toContain('public/img/speakers/heavy.jpg is 600 KB');
    expect(code).toBe(1);
  });

  it('fails on a picture that was cut off halfway', async () => {
    const whole = await readFile(path.join(speakers(), 'good.webp'));
    await writeFile(
      path.join(speakers(), 'half.webp'),
      whole.subarray(0, whole.length / 2)
    );
    const { code, printed } = await run('check-images.mjs');

    expect(printed).toContain('public/img/speakers/half.webp');
    expect(code).toBe(1);
  });

  it('fails on a file that is not a picture, and names only that one', async () => {
    await writeFile(path.join(speakers(), 'page.webp'), '<!doctype html>');
    const { code, printed } = await run('check-images.mjs');

    expect(printed).toContain('public/img/speakers/page.webp');
    expect(printed).toContain('cannot be read as a picture');
    expect(printed).not.toContain('good.webp');
    expect(code).toBe(1);
  });
});
