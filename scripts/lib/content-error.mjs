import path from 'node:path';

const LOADER = 'src/lib/content/index.ts';

/** A file named from the project folder, with / on every computer. */
const fromRoot = (root, file) =>
  path.relative(root, file).split(path.sep).join('/');

/** The message for a file or year folder that is imported but not there. */
function describeMissingFile(error, root) {
  if (error?.code !== 'ERR_LOAD_URL') return undefined;
  const found =
    /^Failed to load url (\S+) .* in (.+)\. Does the file exist/.exec(
      error.message
    );
  if (!found) return undefined;

  const [, wanted, importer] = found;
  const file = fromRoot(root, importer);
  const year = /content\/(\d{4})$/.exec(wanted)?.[1];
  if (file === LOADER && year) {
    return `\n${file}: it lists ${year}, but there is no content/${year}/index.ts. Make it from content/_template, or remove the lines with ${year}.\n`;
  }
  if (file.startsWith('content/') && wanted.startsWith('./')) {
    const missing = path.posix.join(path.posix.dirname(file), `${wanted}.ts`);
    return `\n${file}: it switches on "${wanted}", but there is no ${missing}. Copy that file from content/_template, or put // in front of the line.\n`;
  }
  return undefined;
}

/** The message for a word the code does not know, such as one without quotes. */
function describeUnknownWord(error, root) {
  const word = /^(\S+) is not defined$/.exec(error?.message)?.[1];
  if (error?.name !== 'ReferenceError' || !word) return undefined;

  // The first line of the trace names the file: "at eval (file:2:11)". Its
  // line number is left out, as it counts lines Vite adds.
  const place = /\n\s+at (?:.*\()?(.+):\d+:\d+\)?(?:\n|$)/.exec(error.stack);
  if (!place) return undefined;
  const file = fromRoot(root, place[1]);
  if (file === LOADER) {
    return `\n${file}: "${word}" is listed, but its import line is missing. Add it at the top, like the lines for the other years.\n`;
  }
  if (!file.startsWith('content/')) return undefined;

  return `\n${file}: "${word}" is not known here. If it is text, put quotes around it: '${word}'.\n`;
}

/**
 * What to print when loading content/ fails, for the person editing it.
 * `root` is the project folder, so files are named from there.
 *
 * - A broken content rule (ContentError) already has a message written for
 *   the reader.
 * - A file that cannot be read as code, such as one with a missing comma,
 *   gets a plain first line with the file and line, then what the reader of
 *   the code said and the lines around the mistake.
 * - A file that is imported but not there, and a word without quotes, get
 *   one line that names the file and what to do.
 * - Anything else is unexpected, so all of it is shown.
 */
export function describeContentError(error, root) {
  if (error?.name === 'ContentError') return `\n${error.message}\n`;

  const plain =
    describeMissingFile(error, root) ?? describeUnknownWord(error, root);
  if (plain) return plain;

  const mistake = error?.errors?.[0];
  if (mistake?.code !== 'PARSE_ERROR' || !mistake.id || !mistake.loc) {
    return error;
  }

  const file = fromRoot(root, mistake.id);
  // "[PARSE_ERROR] Expected `,` ..." and then a drawing of the code, which
  // `frame` shows more simply.
  const reason = mistake.message.split('\n')[0].replace(/^\[\w+\] /, '');
  return [
    `${file}, line ${mistake.loc.line}: there is a typing mistake on this line or just before it. Look for a missing comma, or an apostrophe inside '...' (put "..." around that text instead).`,
    '',
    reason,
    '',
    mistake.frame,
    '',
  ].join('\n');
}
