// Mapper: text-block — the value of a multiline string literal ('''...'''), case strings/031.

import { unescapeString } from '../map.ts';

/** The org's message when a line opens `'''` and goes on with text instead of a line break (case strings/022); undefined for any other line. */
export function textBlockOpeningProblem(line: string): string | undefined {
  const m = /'''(?![ \t]*\r?$)([^\s'])/.exec(line);
  return m ? `Unexpected symbol '${m[1]}', was expecting '\\n'.` : undefined;
}

/**
 * The text of a `'''` literal: the line break after the opening quotes is dropped, the indentation every line shares is removed (the
 * line of the closing quotes counts when it holds only blanks), then the escapes are read.
 */
export function textBlockValue(literal: string): string {
  const body = literal.slice(3, -3).replace(/^[ \t]*\r?\n/, '');
  const lines = body.split(/\r?\n/);
  const last = lines.length - 1;
  const indents = lines.flatMap((line, i) => (line.trim() !== '' || i === last ? [/^[ \t]*/.exec(line)![0].length] : []));
  const strip = Math.min(...indents);
  return unescapeString(lines.map((line) => line.slice(strip)).join('\n'));
}
