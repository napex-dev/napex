// SOSL: Test.setFixedSearchResults and Search.query (cases tests/Tst_Sosl). In a test a search returns nothing, or
// the fixed Ids, as the org does; outside a test only the recorded shape (below) is answered, the rest is a gap (docs/explanation/design/principles.md).

import { ApexException, NotImplementedError, definePlugin, type NativeContext, type SoslSearch, type Value } from '@napex/plugin-api';
import { inSystemMode, inUserMode, systemByVersion } from './access-mode.ts';
import { accessView } from './access-view.ts';
import { listOf } from './database-results.ts';
import { countSosl } from './limits.ts';

const STATE = {};
const fixedIds = (ctx: NativeContext) => ctx.runState<{ ids: string[] }>(STATE, () => ({ ids: [] }));

/**
 * The WITH and LIMIT clauses (case soql/102). The org runs SPELL_CORRECTION, SNIPPET, METADATA and LIMIT without
 * changing what this search returns; DIVISION, DATA CATEGORY and PricebookId are refused as the org refuses them.
 * Other clauses (NETWORK, HIGHLIGHT, ...) are gaps.
 */
function checkClauses(ctx: NativeContext, search: SoslSearch): void {
  for (const c of search.clauses) {
    switch (c.kind) {
      case 'limit':
      case 'limitBind':
      case 'spellCorrection':
      case 'snippet':
      case 'mode':
        break;
      case 'metadata':
        if (!/^\w+$/.test(c.value)) throw new NotImplementedError(`SOSL with METADATA = '${c.value}'`, ctx.loc);
        break;
      case 'division':
        throw new ApexException('System.QueryException', 'divisions are not enabled');
      case 'dataCategory':
        throw new ApexException('System.SearchException', `The category group name is not valid for the entities you are searching: ${c.group.replace(/__c$/i, '')}`);
      case 'pricebookId':
        if (!search.returning.some((r) => r.object.toLowerCase() === 'product2')) {
          throw new ApexException('System.SearchException', "PricebookId filter can only be applied to 'Product2' search");
        }
        throw new NotImplementedError('SOSL with PricebookId', ctx.loc);
      case 'other':
        throw new NotImplementedError(`SOSL with ${c.text}`, ctx.loc);
    }
  }
}

/**
 * Outside a test the org's index has not seen a record inserted in the same run: nothing is found. Recorded for exactly
 * one Account in RETURNING, searched with `IN ALL FIELDS` (case soql/102); every other shape is a gap.
 */
const isRecordedEmptyShape = (s: SoslSearch): boolean => s.scope === 'ALL' && s.returning.length === 1 && s.returning[0]!.object.toLowerCase() === 'account';

/** One RETURNING clause as SOQL over the candidate Ids: its own filter, sort and paging apply to its object's rows (case tests/Tst_SoslReturningClauses). */
function soqlOf(r: SoslSearch['returning'][number], ids: string[], limit: number | undefined): string {
  // The Ids are written into the text, so the bind variables of the clause resolve from the caller's locals.
  const inIds = `Id IN (${ids.map((i) => `'${i}'`).join(', ')})`;
  const filter = r.where ? `${inIds} AND (${r.where})` : inIds;
  return `SELECT ${r.fields.join(', ')} FROM ${r.object} WHERE ${filter}${r.orderBy ? ` ORDER BY ${r.orderBy}` : ''}${limit !== undefined ? ` LIMIT ${limit}` : ''}${r.offset ? ` OFFSET ${r.offset}` : ''}`;
}

/** The number a bound LIMIT variable holds. */
function boundLimit(ctx: NativeContext, search: SoslSearch, name: string): number {
  const v = search.binds?.get(name.toLowerCase());
  if (v?.t !== 'Integer' && v?.t !== 'Long') throw new NotImplementedError(`SOSL LIMIT :${name} which is not an Integer`, ctx.loc);
  return Number(v.v);
}

/** A clause's own LIMIT as a number: a literal or a bound variable. */
function clauseLimit(ctx: NativeContext, search: SoslSearch, r: SoslSearch['returning'][number]): number | undefined {
  if (!r.limit) return undefined;
  const text = r.limit.trim();
  const bound = /^:\s*(\w+)$/.exec(text);
  if (bound) return boundLimit(ctx, search, bound[1]!);
  if (!/^\d+$/.test(text)) throw new NotImplementedError(`SOSL RETURNING clause with LIMIT ${text}`, ctx.loc);
  return Number(text);
}

/**
 * The overall LIMIT after the last RETURNING clause is shared out by clause, in order: each clause gets the rest divided
 * by the clauses left, rounded up, and never more than its own LIMIT; what a clause is allotted is spent, found or not (case tests/Tst_SoslOverallLimitShapes).
 */
function limitsOf(ctx: NativeContext, search: SoslSearch): (number | undefined)[] {
  const overall = search.clauses.find((c) => c.kind === 'limit' || c.kind === 'limitBind');
  const own = search.returning.map((r) => clauseLimit(ctx, search, r));
  if (!overall) return own;
  let rest = overall.kind === 'limit' ? overall.n : boundLimit(ctx, search, (overall as { name: string }).name);
  return own.map((limit, i) => {
    const share = Math.min(Math.ceil(rest / (own.length - i)), limit ?? Infinity);
    rest -= share;
    return share;
  });
}

/** Runs a parsed search, inline or from Search.query. */
function runSearch(ctx: NativeContext, search: SoslSearch): Value {
  if (!search.returning.length) throw new NotImplementedError('SOSL without RETURNING', ctx.loc);
  const test = ctx.runningTest();
  const ids = test ? fixedIds(ctx).ids : [];
  checkClauses(ctx, search);
  if (!test && !isRecordedEmptyShape(search)) throw new NotImplementedError('SOSL outside a test', ctx.loc);
  // Outside a test a term needs two characters besides `*`, `(`, `)` and spaces (case soql/244): `()` and `a*` are too short, `{}` is not.
  if (!test && search.term !== undefined && search.term.replace(/[*()\s]/g, '').length < 2) {
    throw new ApexException('System.SearchException', `search term must be longer than one character: ${search.term.trim()}`);
  }
  const run = (): Value => {
    // An object the running user may not read refuses the whole search; a field it may not read is no column, as in SOQL (case tests/Tst_SoslAccess).
    const access = accessView(ctx);
    for (const r of search.returning) {
      const d = ctx.sobject(r.object);
      if (d && !access.canObject(d, 'read')) throw new ApexException('System.SecurityException', `Access to entity '${d.name}' denied`);
    }
    const limits = limitsOf(ctx, search);
    const groups = search.returning.map((r, i) => (ids.length ? ctx.query(soqlOf(r, ids, limits[i]), search.binds ?? null) : listOf(ctx, 'SObject', [])));
    countSosl(ctx);
    return listOf(ctx, 'List<SObject>', groups);
  };
  // A search that names no mode runs in the mode of its class's API version, as a query does (case tests/Tst_ApiVersionAccess).
  const mode = search.clauses.find((c) => c.kind === 'mode')?.mode;
  if (mode === 'user') return inUserMode(ctx, run);
  return mode === 'system' || systemByVersion(ctx) ? inSystemMode(ctx, run) : run();
}

export const searchPlugin = definePlugin({
  name: 'stdlib/search',
  register(r) {
    r.defineSearchEngine(runSearch);
    r.defineClass('Test', {
      namespace: 'System',
      statics: {
        // The next searches in the test return these records, whatever they look for; a later call replaces them.
        setFixedSearchResults: {
          params: ['List<Id>'],
          returns: 'void',
          impl: (_ctx, [ids]) => {
            const items = ids?.t === 'Ref' ? ((ids.v.native as { items?: Value[] } | undefined)?.items ?? []) : [];
            fixedIds(_ctx).ids = items.flatMap((v) => (v?.t === 'String' ? [v.v] : []));
          },
        },
      },
    });
    r.defineClass('Search', {
      namespace: 'System',
      statics: {
        query: {
          params: ['String'],
          returns: 'List<List<SObject>>',
          impl: (ctx, [q]) => {
            if (q?.t !== 'String') throw new NotImplementedError('Search.query of null', ctx.loc);
            return runSearch(ctx, ctx.sosl(q.v));
          },
        },
      },
    });
  },
});
