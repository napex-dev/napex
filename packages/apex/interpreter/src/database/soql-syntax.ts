// Interpreter: soql-syntax — the message the org gives in a QueryException when a WHERE condition is not SOQL (cases soql/190, 191, 524, 531, 538, 560).

const WORDS = new Set([
  'AND', 'OR', 'NOT', 'LIKE', 'IN', 'INCLUDES', 'EXCLUDES', 'WHERE', 'ORDER', 'BY', 'GROUP', 'HAVING', 'LIMIT', 'OFFSET', 'FOR', 'WITH', 'ASC', 'DESC', 'NULLS', 'FIRST', 'LAST', 'SECURITY_ENFORCED', 'USER_MODE', 'SYSTEM_MODE', 'TRUE', 'FALSE', 'NULL', 'UPDATE', 'VIEW', 'REFERENCE', 'ALL', 'ROWS', 'FROM', 'SELECT',
]);

export function syntaxMessage(text: string): string | undefined {
  if (/[=<>]\s*\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?(?![\d.Z+-])|Z)/i.test(text)) return "unexpected token: ':'";
  const where = /\bWHERE\b([\s\S]*)$/i.exec(text)?.[1];
  if (where === undefined) return undefined;
  const body = where.replace(/'(?:[^'\\]|\\.)*'/g, "''");
  const unexpected = (token: string) => `unexpected token: '${token}'`;
  if (/==/.test(body)) return unexpected('=');
  const afterString = /''[A-Za-z_]\w*(['%])/.exec(body)?.[1];
  if (afterString) return unexpected(afterString);
  const notLike = /(?<![\w.])(?!(?:AND|OR|NOT)\b)[A-Za-z_][\w.]*\s+NOT\s+LIKE\b/i.exec(body)?.[0];
  if (notLike) return unexpected(notLike);
  if (/\bAND\s+NOT\s+[A-Za-z_][\w.]*\s+LIKE\b/i.test(body)) return unexpected('NOT');
  const empty = /[A-Za-z_][\w.]*\s+(?:NOT\s+)?IN\s*\(\s*\)/i.exec(body)?.[0];
  if (empty) return unexpected(empty);
  if (/\b(?:INCLUDES|EXCLUDES)\s*\(\s*\)/i.test(body)) return unexpected(')');
  for (const m of body.matchAll(/(?<![\w.:])([A-Za-z_][\w.]*)(?=\s+([A-Za-z_]\w*)(?![\w(:]))/g)) {
    const [, left, word] = m;
    if (!WORDS.has(left!.toUpperCase()) && !WORDS.has(word!.toUpperCase())) return unexpected(`${left} ${word}`);
  }
  const bare = /(?:!=|<=|>=|=|<|>)\s*([A-Za-z_]\w*)(?![\w(:.])/.exec(body)?.[1];
  if (bare && !WORDS.has(bare.toUpperCase()) && !/^[A-Z_]+$/.test(bare)) return unexpected(bare);
  if (/(?:!=|<=|>=|=|<|>|\bAND|\bOR|\bNOT|\bLIKE|\bIN)\s*$/i.test(body)) return unexpected('<EOF>');
  const open = (body.match(/\(/g) ?? []).length;
  const close = (body.match(/\)/g) ?? []).length;
  if (open > close) return "missing value at '<EOF>'";
  return undefined;
}
