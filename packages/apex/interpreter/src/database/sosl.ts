// Interpreter: SOSL — inline, the bound term evaluated first, then handed to the search engine; and SOSL given as a string.

import { ApexSyntaxError, parseSosl, type Expr, type SoslExpr } from '@napex/apex-parser';
import { ApexException, NotImplementedError, type SoslSearch, type SourceLoc, type Value } from '@napex/apex-model';

export const searchOf = ({ scope, returning, clauses }: SoslExpr): SoslSearch => ({ scope, returning, clauses });

export function searchText(text: string, loc: SourceLoc, valueOf: (name: string) => Value | undefined): SoslSearch {
  const literal = findTerm(text);
  if (/\bWITH\s+SECURITY_ENFORCED\b/i.test(text.replace(/'(?:\\[\s\S]|[^'\\])*'/g, "''"))) throw new ApexException('System.QueryException', 'Invalid WITH SECURITY_ENFORCED clause');
  try {
    const parsed = parseSosl(text, loc.file);
    const term = parsed.find ? { bound: boundTerm(parsed.find, loc, valueOf) } : literal;
    return { ...boundLimits(searchOf(parsed), valueOf), ...(term !== undefined && { term }) };
  } catch (err) {
    if (!(err instanceof ApexSyntaxError)) throw err;
    if (/^Invalid string literal/.test(err.errors[0]!.message)) throw new ApexException('System.QueryException', err.errors[0]!.message);
    throw new NotImplementedError(`SOSL string the parser rejects: ${text}`, loc);
  }
}

function boundLimits(search: SoslSearch, valueOf: (name: string) => Value | undefined): SoslSearch {
  const numberOf = (name: string) => {
    const v = valueOf(name);
    return v?.t === 'Integer' || v?.t === 'Long' ? Number(v.v) : undefined;
  };
  const nulls = search.clauses.flatMap((c) => (c.kind === 'limitBind' && valueOf(c.name) === null ? [[c.name.toLowerCase(), null] as const] : []));
  return {
    ...search,
    ...(nulls.length && { binds: new Map(nulls) }),
    returning: search.returning.map((r) => {
      const name = /^:\s*(\w+)$/.exec(r.limit?.trim() ?? '')?.[1];
      const n = name === undefined ? undefined : numberOf(name);
      return n === undefined ? r : { ...r, limit: String(n) };
    }),
    clauses: search.clauses.map((c) => {
      const n = c.kind === 'limitBind' ? numberOf(c.name) : undefined;
      return n === undefined ? c : { kind: 'limit', n };
    }),
  };
}

function boundTerm(expr: Expr, loc: SourceLoc, valueOf: (name: string) => Value | undefined): Value {
  const value = expr.kind === 'Name' ? valueOf(expr.name) : undefined;
  if (value === undefined) throw new NotImplementedError('a SOSL FIND bind variable that is not a variable in scope', loc);
  return value;
}

function findTerm(text: string): string | undefined {
  const term = /^\s*FIND\s+'((?:\\[\s\S]|[^'\\])*)'/i.exec(text)?.[1];
  const bracket = (term?.match(/\\[\s\S]/g) ?? []).find((e) => e === '\\(' || e === '\\)');
  if (bracket) throw new ApexException('System.QueryException', `Invalid string literal '${term}'. Illegal character sequence '${bracket}' in string literal.`);
  return term;
}
