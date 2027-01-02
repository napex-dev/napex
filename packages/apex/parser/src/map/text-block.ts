// Mapper: text-block — the lines of a multiline string literal ('''...''') without their indent, case strings/031.

export function textBlockOpeningProblem(line: string): string | undefined {
  const m = /'''(?![ \t]*\r?$)([^\s'])/.exec(line);
  return m ? `Unexpected symbol '${m[1]}', was expecting '\\n'.` : undefined;
}

export function textBlockLines(literal: string): string {
  const body = literal.slice(3, -3).replace(/^[ \t]*\r?\n/, '');
  const lines = body.split(/\r?\n/);
  const last = lines.length - 1;
  const indents = lines.flatMap((line, i) => (line.trim() !== '' || i === last ? [/^[ \t]*/.exec(line)![0].length] : []));
  const strip = Math.min(...indents);
  return lines.map((line) => line.slice(strip)).join('\n');
}
