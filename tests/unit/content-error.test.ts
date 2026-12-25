// What `npm run check-content` prints for a typing mistake in content/. The
// mistakes are made in a folder of their own and read with the same tool.
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import type { ViteDevServer } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { describeContentError } from '../../scripts/lib/content-error.mjs';
import { startSiteLoader } from '../../scripts/lib/load-site.mjs';

let root: string;
let server: ViteDevServer;

beforeAll(async () => {
  root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'ousac-typo-')));
  server = await startSiteLoader({ root, configFile: false });
});

afterAll(async () => {
  await server.close();
  await rm(root, { recursive: true, force: true });
});

/** What is printed for a file with these lines. */
async function printedFor(name: string, lines: string[]): Promise<unknown> {
  const file = path.join(root, name);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, lines.join('\n'));
  // Two tests may use the same file name: forget what was read before.
  server.moduleGraph.invalidateAll();
  try {
    await server.ssrLoadModule(`/${name}`);
  } catch (error) {
    return describeContentError(error, root);
  }
  throw new Error('Expected the file to be refused, but it loaded.');
}

describe('describeContentError', () => {
  it.each([
    {
      mistake: 'a missing comma',
      name: 'comma.ts',
      lines: ['export const event = {', "  city: 'Toronto'", '  year: 2027,'],
      line: 3,
    },
    {
      mistake: 'an apostrophe inside single quotes',
      name: 'apostrophe.ts',
      lines: [
        'export const event = {',
        '  year: 2027,',
        "  summary: 'The students' own work.',",
      ],
      line: 3,
    },
  ])(
    'names the file and line first for $mistake, with no stack trace',
    async ({ name, lines, line }) => {
      const printed = String(await printedFor(name, [...lines, '};']));
      const [first, ...rest] = printed.split('\n');

      expect(first).toContain(`${name}, line ${line}: `);
      expect(first).toContain('missing comma');
      expect(first).toContain('apostrophe');
      // Then what was expected and the line itself, once each.
      expect(rest.join('\n').match(/Expected/g)).toHaveLength(1);
      expect(rest.join('\n')).toContain(lines[line - 1].trim());
      expect(printed).not.toMatch(/\n\s+at |PARSE_ERROR|node_modules/);
    }
  );

  it('says to make a file that a year switches on but does not have', async () => {
    const printed = await printedFor('content/2027/index.ts', [
      "export { speakers } from './speakers';",
    ]);

    expect(printed).toBe(
      '\ncontent/2027/index.ts: it switches on "./speakers", but there is no content/2027/speakers.ts. Copy that file from content/_template, or put // in front of the line.\n'
    );
  });

  it('says to make a year folder that is listed but not there', async () => {
    const printed = String(
      await printedFor('src/lib/content/index.ts', [
        "import * as conference2028 from '/content/2028';",
        'export default conference2028;',
      ])
    );

    expect(printed).toContain('src/lib/content/index.ts: ');
    expect(printed).toContain('there is no content/2028/index.ts');
    expect(printed).not.toMatch(/\n\s+at |node_modules/);
  });

  it('says to import a year that is listed without its import line', async () => {
    const printed = await printedFor('src/lib/content/index.ts', [
      "export const yearFolders = { '2028': conference2028 };",
    ]);

    expect(printed).toBe(
      '\nsrc/lib/content/index.ts: "conference2028" is listed, but its import line is missing. Add it at the top, like the lines for the other years.\n'
    );
  });

  it('says to add quotes round a word that has none', async () => {
    const printed = await printedFor('content/2027/event.ts', [
      'export const event = {',
      '  status: closed,',
      '};',
    ]);

    expect(printed).toBe(
      '\ncontent/2027/event.ts: "closed" is not known here. If it is text, put quotes around it: \'closed\'.\n'
    );
  });

  it('prints a broken content rule as it was written', () => {
    const error = Object.assign(new Error('The content has a problem.'), {
      name: 'ContentError',
    });

    expect(describeContentError(error, root)).toBe(
      '\nThe content has a problem.\n'
    );
  });

  it('shows all of an error it does not know', () => {
    const error = new Error('Something else.');
    // A mistake in the site's code, not in a content file.
    const inCode = new ReferenceError('thing is not defined');

    expect(describeContentError(error, root)).toBe(error);
    expect(describeContentError(inCode, root)).toBe(inCode);
  });
});
