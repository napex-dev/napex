import { describe, expect, it } from 'vitest';
import { parseAnonymous, parseSosl, type LocalVarDecl, type SoqlExpr } from './index.ts';

function soqlOf(query: string): SoqlExpr {
  const decl = parseAnonymous(`Object x = [${query}];`).body.stmts[0] as LocalVarDecl;
  return decl.decls[0]!.init as SoqlExpr;
}

describe('SOQL in the parser', () => {
  it('keeps the query text, columns into it, and the clauses', () => {
    const q = soqlOf(`SELECT Name, Account.Name, (SELECT Id FROM Contacts) FROM Account WHERE (Name = 'a' OR Name LIKE :p) AND (NOT Id IN :ids) ORDER BY Name DESC NULLS LAST LIMIT 5 OFFSET :n`);
    expect(q.text.startsWith('SELECT Name, Account.Name')).toBe(true);
    expect(q.query.select[0]).toEqual({ kind: 'field', path: ['Name'], col: 8 });
    expect(q.query.select[1]).toMatchObject({ kind: 'field', path: ['Account', 'Name'] });
    expect(q.query.select[2]).toMatchObject({ kind: 'children', query: { from: 'Contacts' } });
    expect(q.query.from).toBe('Account');
    expect(q.query.where).toMatchObject({ kind: 'and', items: [{ kind: 'or' }, { kind: 'not' }] });
    expect(q.query.orderBy).toEqual([{ path: ['Name'], col: q.text.indexOf('Name DESC') + 1, desc: true, nullsLast: true }]);
    expect(q.query.limit).toMatchObject({ kind: 'literal' });
    expect(q.query.offset).toMatchObject({ kind: 'bind' });
    expect(q.query.unsupported).toBeUndefined();
  });

  it('marks clauses it does not run', () => {
    expect(soqlOf('SELECT Id FROM Account GROUP BY ROLLUP(Id)').query.unsupported).toBeUndefined();
    expect(soqlOf('SELECT Id FROM Account GROUP BY ROLLUP(Id)').query.grouping).toBe('rollup');
    expect(soqlOf('SELECT Id FROM Account FOR VIEW').query.unsupported).toBe('FOR VIEW, FOR REFERENCE or FOR UPDATE');
    expect(soqlOf('SELECT Id FROM Account FOR UPDATE').query.unsupported).toBeUndefined();
    expect(soqlOf('SELECT convertCurrency(AnnualRevenue) FROM Account').query.unsupported).toBe("'convertCurrency(AnnualRevenue)' in SELECT");
    expect(soqlOf('SELECT MAX(Name) FROM Account').query.unsupported).toBeUndefined();
  });
});

describe('SOSL scope and clauses in the parser', () => {
  it('parses the scope and the WITH and LIMIT clauses', () => {
    const s = parseSosl(`FIND 'x' IN NAME FIELDS RETURNING Account(Name) WITH SPELL_CORRECTION = false LIMIT 2`);
    expect(s.scope).toBe('NAME');
    expect(s.clauses).toEqual([{ kind: 'spellCorrection', on: false }, { kind: 'limit', n: 2 }]);
  });
});
