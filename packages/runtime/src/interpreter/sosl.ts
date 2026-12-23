// Interpreter: SOSL — inline, the bound term evaluated first, then handed to the search engine; and SOSL given as a string.

import { ApexSyntaxError, parseSosl, type SoslExpr } from '@napex/parser';
import type * as A from '@napex/parser';
import { ApexException, NotImplementedError, type SoslSearch, type SourceLoc, type Value } from '@napex/plugin-api';
import { compileExpr } from '../interpreter.ts';
import { nested } from './calls.ts';
import type { Build, Code } from './compiled.ts';
import { nativeContext } from './context.ts';

/** The search as the engine gets it: the parsed query without its source location. */
const searchOf = ({ scope, returning, clauses }: SoslExpr): SoslSearch => ({ scope, returning, clauses });

export function soslCode(b: Build, e: A.SoslExpr): Code {
  const find = e.find && compileExpr(b, e.find);
  // The binds of the RETURNING clauses are read as inline SOQL reads them: locals, then fields of the class.
  const names = e.returning.flatMap((r) => [...[r.where, r.orderBy, r.limit, r.offset].join(' ').matchAll(/:\s*(\w+)/g)].map((m) => m[1]!));
  for (const c of e.clauses) if (c.kind === 'limitBind') names.push(c.name);
  const bound = new Map(names.map((name) => [name.toLowerCase(), compileExpr(b, { kind: 'Name', name, loc: e.loc })]));
  return (rt, f) => {
    find?.(rt, f);
    rt.here = e.loc;
    const engine = rt.natives.searchEngine;
    if (!engine) throw new NotImplementedError('inline SOSL without a search engine', e.loc);
    const binds = new Map<string, Value>();
    for (const [name, value] of bound) binds.set(name, value(rt, f));
    rt.here = e.loc;
    return nested(rt, () => engine(nativeContext(rt, e.loc), { ...searchOf(e), binds }));
  };
}

/** SOSL given as a string (Search.query). Text the parser rejects is not implemented: the org's errors for it are not recorded. */
export function searchText(text: string, loc: SourceLoc): SoslSearch {
  const term = findTerm(text);
  try {
    return { ...searchOf(parseSosl(text, loc.file)), ...(term !== undefined && { term }) };
  } catch (err) {
    if (!(err instanceof ApexSyntaxError)) throw err;
    throw new NotImplementedError(`SOSL string the parser rejects: ${text}`, loc);
  }
}

/** The FIND term as it is written; a bracket takes no backslash in it (case soql/244). */
function findTerm(text: string): string | undefined {
  const term = /^\s*FIND\s+'((?:\\[\s\S]|[^'\\])*)'/i.exec(text)?.[1];
  const bracket = (term?.match(/\\[\s\S]/g) ?? []).find((e) => e === '\\(' || e === '\\)');
  if (bracket) throw new ApexException('System.QueryException', `Invalid string literal '${term}'. Illegal character sequence '${bracket}' in string literal.`);
  return term;
}
