// Mapper: from-as — `FROM Account AS x`: the org takes the AS, the grammar does not, so it is blanked before parsing (case soql/298).

// Text literals and comments are matched first and kept as written.
const AS_IN_FROM =
  /'(?:[^'\\\n]|\\.)*'|\/\/[^\n]*|\/\*[\s\S]*?\*\/|(\bFROM\s+[A-Za-z][\w.]*\s+)AS(?=\s+(?!(?:WHERE|WITH|GROUP|ORDER|HAVING|LIMIT|OFFSET|FOR|ALL|USING|UPDATE)\b)[A-Za-z])/gi;

/** The source with each such AS replaced by as many spaces, so every position stays. */
export function blankFromAs(source: string): string {
  return source.replace(AS_IN_FROM, (match, before: string | undefined) => (before === undefined ? match : `${before}  `));
}
