// Keeps the student guide true: what README.md and DEVELOPMENT.md name must
// exist, and the files a new year is copied from must pass the content rules.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import * as template from '@content/_template';
import { archive } from '@content/_template/archive';
import { schedule } from '@content/_template/schedule';
import { speakers } from '@content/_template/speakers';
import { sponsors } from '@content/_template/sponsors';
import { validateConference } from '@/lib/content';

const read = (file: string) => readFileSync(file, 'utf8');

const headingsOf = (file: string) =>
  [...read(file).matchAll(/^#+ (.+)$/gm)].map(([, heading]) => heading);

/** The #link GitHub gives a heading. */
const anchorOf = (heading: string) =>
  heading
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s/g, '-');

describe.each(['README.md', 'DEVELOPMENT.md'])('%s', (file) => {
  const text = read(file);

  it('links only to files and sections that exist', () => {
    const broken = [...text.matchAll(/\]\(([^)\s]+)\)/g)]
      .map(([, link]) => link)
      .filter((link) => !link.startsWith('https://'))
      .filter((link) => {
        const [page, anchor] = link.split('#');
        const target = page || file;
        if (!existsSync(target)) return true;
        return anchor && !headingsOf(target).map(anchorOf).includes(anchor);
      });

    expect(broken).toEqual([]);
  });

  it('names only commands that are in package.json', () => {
    const { scripts } = JSON.parse(read('package.json'));
    const unknown = [...text.matchAll(/npm run ([\w:-]+)/g)]
      .map(([, name]) => name)
      .filter((name) => !(name in scripts));

    expect(unknown).toEqual([]);
  });

  it('names only files and folders that exist', () => {
    // Not originals/: that folder is only on a student's own computer.
    const folders = 'content|src|public|scripts|tests';
    const missing = [
      ...text.matchAll(new RegExp(`\`((?:${folders})/[^\`\\s]*)\``, 'g')),
    ]
      .map(([, name]) => name)
      .filter((name) => {
        const real = name
          // An example year has the files of the template.
          .replace(/^content\/\d{4}(?=\/|$)/, 'content/_template')
          // The folder a year's own folder goes in.
          .replace(/<year>.*/, '');
        return !existsSync(real);
      });

    expect(missing).toEqual([]);
  });
});

describe('sections of DEVELOPMENT.md named in other files', () => {
  const headings = headingsOf('DEVELOPMENT.md');

  it('has the section that a failed check points to', () => {
    expect(headings).toContain('Fix a failed check');
  });

  it('has every section that content/ and the pull request form point to', () => {
    const files = readdirSync('content', { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.ts'))
      .map((file) => path.join('content', file));
    files.push('.github/pull_request_template.md');
    const missing = files.flatMap((file) =>
      // A comment can break over two lines.
      [
        ...read(file)
          .replace(/\s*\n\s*\/\/\s*/g, ' ')
          .matchAll(/"([^"]+)" in DEVELOPMENT\.md/g),
      ]
        .map(([, section]) => section)
        .filter((section) => !headings.includes(section))
        .map((section) => `${file}: ${section}`)
    );

    expect(missing).toEqual([]);
  });
});

describe('content/_template', () => {
  const everyImageExists = () => true;

  it('passes the content rules as it is copied', () => {
    expect(() => validateConference(template, everyImageExists)).not.toThrow();
  });

  const { event } = template;
  const full = { event, speakers, schedule, sponsors, archive };

  it('passes the content rules with every file on and the speaker named', () => {
    const named = speakers.map((speaker) => ({
      ...speaker,
      firstName: 'Sam',
      lastName: 'Lee',
    }));

    expect(() =>
      validateConference({ ...full, speakers: named }, everyImageExists)
    ).not.toThrow();
  });

  it('is refused while the example speaker still has no real name', () => {
    expect(() => validateConference(full, everyImageExists)).toThrow(
      'This is the example name.'
    );
  });
});
