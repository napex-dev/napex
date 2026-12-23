// Interpreter: soql-syntax — the message the org gives in a QueryException when a WHERE condition is not SOQL (cases soql/190, 191).

const WORDS = new Set([
  'AND', 'OR', 'NOT', 'LIKE', 'IN', 'INCLUDES', 'EXCLUDES', 'WHERE', 'ORDER', 'BY', 'GROUP', 'HAVING', 'LIMIT', 'OFFSET', 'FOR', 'WITH', 'ASC', 'DESC', 'NULLS', 'FIRST', 'LAST', 'SECURITY_ENFORCED', 'USER_MODE', 'SYSTEM_MODE', 'TRUE', 'FALSE', 'NULL', 'UPDATE', 'VIEW', 'REFERENCE', 'ALL', 'ROWS', 'FROM', 'SELECT',
]);

/**
 * The QueryException message for a query the parser rejected, or undefined where no recording says.
 * A field followed by a word that is no operator names both (`Name Equals`); `==` names `=`; a bare word on the right of a comparison names itself;
 * a condition that stops after an operator or AND names the end of the text; an unclosed parenthesis is a missing value.
 */
export function syntaxMessage(text: string): string | undefined {
  // A datetime literal without its seconds or its offset from GMT ends at a colon the grammar does not take (case soql/246).
  if (/[=<>]\s*\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?(?![\d.Z+-])|Z)/i.test(text)) return "unexpected token: ':'";
  const where = /\bWHERE\b([\s\S]*)$/i.exec(text)?.[1];
  if (where === undefined) return undefined;
  const body = where.replace(/'(?:[^'\\]|\\.)*'/g, "''");
  const unexpected = (token: string) => `unexpected token: '${token}'`;
  if (/==/.test(body)) return unexpected('=');
  // An empty value list names the whole comparison as it is written (case soql/250).
  const empty = /[A-Za-z_][\w.]*\s+(?:NOT\s+)?IN\s*\(\s*\)/i.exec(body)?.[0];
  if (empty) return unexpected(empty);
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
