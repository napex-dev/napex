// SOSL: each RETURNING clause is a query over the Ids a test fixed, with its share of the overall LIMIT; unrecorded shapes outside a test are a gap (cases soql/102, 244, tests/Tst_Sosl, tests/Tst_SoslOverallLimitShapes).
import { ApexException, NotImplementedError, type SoslSearch, type SourceLoc, type Value } from '@napex/apex-model';
import { accessView, inMode, type Caller } from '../../access/index.ts';
import { countSosl, uncountedQuery, type OrgRun } from '../../records/index.ts';

type Returning = SoslSearch['returning'][number];

export interface Searching {
  inTest: boolean;
  ask(soql: string): Value;
}

export function find(run: OrgRun, caller: Caller, search: SoslSearch, { inTest, ask }: Searching): (Value | undefined)[] {
  const { loc } = caller;
  if (!search.returning.length) throw new NotImplementedError('SOSL without RETURNING', loc);
  const ids = inTest ? run.search.fixedIds : [];
  checkClauses(search, loc);
  if (!inTest && !isRecordedEmptyShape(search)) throw new NotImplementedError('SOSL outside a test', loc);
  if (!inTest && search.term !== undefined && search.term.replace(/[*()\s]/g, '').length < 2) {
    throw new ApexException('System.SearchException', `search term must be longer than one character: ${search.term.trim()}`);
  }
  const answer = () => {
    const access = accessView(run, caller);
    for (const r of search.returning) {
      const d = run.host.sobject(r.object);
      if (d && !access.canObject(d, 'read')) throw new ApexException('System.SecurityException', `Access to entity '${d.name}' denied`);
    }
    const limits = limitsOf(search, loc);
    const groups = search.returning.map((r, i) => (ids.length ? uncountedQuery(run, () => ask(soqlOf(r, ids, limits[i]))) : undefined));
    countSosl(run, loc);
    return groups;
  };
  const mode = search.clauses.find((c) => c.kind === 'mode')?.mode;
  if (mode === 'user') return inMode(run, 'user', answer);
  return mode === 'system' || accessView(run, caller).defaultsToSystem() ? inMode(run, 'system', answer) : answer();
}

function checkClauses(search: SoslSearch, loc: SourceLoc): void {
  for (const c of search.clauses) {
    switch (c.kind) {
      case 'limit':
      case 'limitBind':
      case 'spellCorrection':
      case 'snippet':
      case 'mode':
        break;
      case 'metadata':
        if (!/^\w+$/.test(c.value)) throw new NotImplementedError(`SOSL with METADATA = '${c.value}'`, loc);
        break;
      case 'division':
        throw new ApexException('System.QueryException', 'divisions are not enabled');
      case 'dataCategory':
        throw new ApexException('System.SearchException', `The category group name is not valid for the entities you are searching: ${c.group.replace(/__c$/i, '')}`);
      case 'pricebookId':
        if (!search.returning.some((r) => r.object.toLowerCase() === 'product2')) {
          throw new ApexException('System.SearchException', "PricebookId filter can only be applied to 'Product2' search");
        }
        throw new NotImplementedError('SOSL with PricebookId', loc);
      case 'other':
        throw new NotImplementedError(`SOSL with ${c.text}`, loc);
    }
  }
}

const isRecordedEmptyShape = (s: SoslSearch): boolean => s.scope === 'ALL' && s.returning.length === 1 && s.returning[0]!.object.toLowerCase() === 'account';

function soqlOf(r: Returning, ids: readonly string[], limit: number | undefined): string {
  const inIds = `Id IN (${ids.map((i) => `'${i}'`).join(', ')})`;
  const filter = r.where ? `${inIds} AND (${r.where})` : inIds;
  return `SELECT ${r.fields.join(', ')} FROM ${r.object} WHERE ${filter}${r.orderBy ? ` ORDER BY ${r.orderBy}` : ''}${limit !== undefined ? ` LIMIT ${limit}` : ''}${r.offset ? ` OFFSET ${r.offset}` : ''}`;
}

function boundLimit(search: SoslSearch, name: string, loc: SourceLoc): number {
  const v = search.binds?.get(name.toLowerCase());
  if (v?.t !== 'Integer' && v?.t !== 'Long') throw new NotImplementedError(`SOSL LIMIT :${name} which is not an Integer`, loc);
  return Number(v.v);
}

function clauseLimit(search: SoslSearch, r: Returning, loc: SourceLoc): number | undefined {
  if (!r.limit) return undefined;
  const text = r.limit.trim();
  const bound = /^:\s*(\w+)$/.exec(text);
  if (bound) return boundLimit(search, bound[1]!, loc);
  if (!/^\d+$/.test(text)) throw new NotImplementedError(`SOSL RETURNING clause with LIMIT ${text}`, loc);
  return Number(text);
}

function limitsOf(search: SoslSearch, loc: SourceLoc): (number | undefined)[] {
  const overall = search.clauses.find((c) => c.kind === 'limit' || c.kind === 'limitBind');
  const own = search.returning.map((r) => clauseLimit(search, r, loc));
  if (!overall) return own;
  let rest = overall.kind === 'limit' ? overall.n : boundLimit(search, (overall as { name: string }).name, loc);
  return own.map((limit, i) => {
    const share = Math.min(Math.ceil(rest / (own.length - i)), limit ?? Infinity);
    rest -= share;
    return share;
  });
}
