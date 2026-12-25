// Interpreter: SOSL — inline, the bound term evaluated first, then handed to the search engine; and SOSL given as a string.

import { ApexSyntaxError, parseSosl, type SoslExpr } from '@napex/apex-parser';
import { ApexException, NotImplementedError, type SoslSearch, type SourceLoc } from '@napex/apex-model';

export const searchOf = ({ scope, returning, clauses }: SoslExpr): SoslSearch => ({ scope, returning, clauses });

export function searchText(text: string, loc: SourceLoc): SoslSearch {
  const term = findTerm(text);
  try {
    return { ...searchOf(parseSosl(text, loc.file)), ...(term !== undefined && { term }) };
  } catch (err) {
    if (!(err instanceof ApexSyntaxError)) throw err;
    throw new NotImplementedError(`SOSL string the parser rejects: ${text}`, loc);
  }
}

function findTerm(text: string): string | undefined {
  const term = /^\s*FIND\s+'((?:\\[\s\S]|[^'\\])*)'/i.exec(text)?.[1];
  const bracket = (term?.match(/\\[\s\S]/g) ?? []).find((e) => e === '\\(' || e === '\\)');
  if (bracket) throw new ApexException('System.QueryException', `Invalid string literal '${term}'. Illegal character sequence '${bracket}' in string literal.`);
  return term;
}
