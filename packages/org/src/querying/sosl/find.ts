// SOSL: each RETURNING clause is a query over the Ids a test fixed, with its share of the overall LIMIT; unrecorded shapes outside a test are a gap (cases soql/102, 244, tests/Tst_Sosl, tests/Tst_FixedSearchMadeIds, tests/Tst_SoslOverallLimitShapes).
import { ApexException, NO_ID, NotImplementedError, uncatchableException, validId18, type SoslSearch, type SourceLoc, type Value } from '@napex/apex-model';
import { accessView, inMode, type Caller } from '../../access/index.ts';
import { countSosl, uncountedQuery, type OrgRun } from '../../records/index.ts';
import { notSupported } from '../soql/errors.ts';

type Returning = SoslSearch['returning'][number];

export interface Searching {
  inTest: boolean;
  dynamic: boolean;
  level?: 'system' | 'user';
  ask(soql: string): Value;
}

const NO_RECORD = '000000000000000AAA';

export function checkSearchText(text: string): void {
  if (!text.trim()) throw new ApexException('System.QueryException', 'Entities should be explictly specified in SOSL call in Apex');
}

export function find(run: OrgRun, caller: Caller, search: SoslSearch, { inTest, dynamic, level, ask }: Searching): (Value | undefined)[] {
  const { loc } = caller;
  if (!search.returning.length) throw new NotImplementedError('SOSL without RETURNING', loc);
  const ids = inTest ? run.search.fixedIds : [];
  checkSearchable(run, search, dynamic, loc);
  checkClauses(search, loc);
  if (!inTest && !isRecordedEmptyShape(search)) throw new NotImplementedError('SOSL outside a test', loc);
  checkTerm(run, search, inTest, loc);
  const answer = () => {
    const access = accessView(run, caller);
    const readable = (object: string) => {
      const d = run.host.sobject(object);
      return !d || access.canObject(d, 'read');
    };
    const denied = level ? undefined : search.returning.find((r) => !readable(r.object));
    if (denied) throw new ApexException('System.SecurityException', `Access to entity '${run.host.sobject(denied.object)!.name}' denied`);
    const limits = limitsOf(run, search, dynamic, loc);
    if (ids.some((id) => id.length !== 18 && id !== NO_ID)) throw uncatchableException('System.UnexpectedException', 'Search unavailable');
    const known = ids.filter((id) => validId18(id));
    const groups = search.returning.map((r, i) => {
      if (level === 'user' && !readable(r.object)) throw notSupported(r.object.toLowerCase());
      const found = () => uncountedQuery(run, () => ask(soqlOf(r, known.length ? known : [NO_RECORD], limits[i])));
      if (ids.length) return found();
      if (level === 'user') found();
      return undefined;
    });
    if (level && search.clauses.some((c) => c.kind === 'mode')) {
      throw new ApexException('System.SecurityException', 'Cannot use the WITH AccessLevel clause in dynamic queries that also specify an access level.');
    }
    countSosl(run, loc);
    return groups;
  };
  if (level) return inMode(run, level, answer);
  const mode = search.clauses.find((c) => c.kind === 'mode')?.mode;
  if (mode === 'user') return inMode(run, 'user', answer);
  return mode === 'system' || accessView(run, caller).defaultsToSystem() ? inMode(run, 'system', answer) : answer();
}

function checkSearchable(run: OrgRun, search: SoslSearch, dynamic: boolean, loc: SourceLoc): void {
  for (const r of search.returning) {
    const d = run.host.sobject(r.object);
    if (!d || !/__c$/i.test(d.name) || d.searchable) continue;
    if (!dynamic || d.partial) throw new NotImplementedError(`SOSL of ${d.name}, which does not allow search`, loc);
    throw new ApexException('System.QueryException', `entity type ${d.name} does not support search`);
  }
}

function checkTerm(run: OrgRun, search: SoslSearch, inTest: boolean, loc: SourceLoc): void {
  const refuse = (type: string, message: string): never => {
    countSosl(run, loc);
    throw new ApexException(type, message);
  };
  const boundText = (value: Value): string => {
    if (value === null) return refuse('System.NullPointerException', 'Attempt to de-reference a null object');
    if (value.t === 'Integer') return refuse('System.TypeException', 'Invalid conversion from runtime type Integer to String');
    if (value.t !== 'String') throw new NotImplementedError(`a SOSL FIND bind variable of type ${value.t}`, loc);
    return value.v;
  };
  const term = typeof search.term === 'object' ? boundText(search.term.bound) : search.term;
  if (!inTest && term !== undefined && term.replace(/[*()\s]/g, '').length < 2) refuse('System.SearchException', `search term must be longer than one character: ${term.trim()}`);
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
  if (bound) {
    const own = boundLimit(search, bound[1]!, loc);
    if (own < 0) throw new NotImplementedError('a SOSL RETURNING clause with a negative LIMIT', loc);
    return own;
  }
  if (!/^\d+$/.test(text)) throw new NotImplementedError(`SOSL RETURNING clause with LIMIT ${text}`, loc);
  return Number(text);
}

function overallLimit(run: OrgRun, search: SoslSearch, overall: SoslSearch['clauses'][number], dynamic: boolean, loc: SourceLoc): number | undefined {
  if (overall.kind !== 'limit' && overall.kind !== 'limitBind') return undefined;
  if (overall.kind === 'limitBind' && dynamic && search.binds?.get(overall.name.toLowerCase()) === null) {
    countSosl(run, loc);
    throw new ApexException('System.NullPointerException', 'Attempt to de-reference a null object');
  }
  const limit = overall.kind === 'limit' ? overall.n : boundLimit(search, overall.name, loc);
  if (limit >= 0) return limit;
  if (!dynamic) throw new NotImplementedError('inline SOSL with a negative LIMIT', loc);
  return undefined;
}

function limitsOf(run: OrgRun, search: SoslSearch, dynamic: boolean, loc: SourceLoc): (number | undefined)[] {
  const overall = search.clauses.find((c) => c.kind === 'limit' || c.kind === 'limitBind');
  const own = search.returning.map((r) => clauseLimit(search, r, loc));
  let rest = overall && overallLimit(run, search, overall, dynamic, loc);
  if (rest === undefined) return own;
  return own.map((limit, i) => {
    const share = Math.min(Math.ceil(rest! / (own.length - i)), limit ?? Infinity);
    rest! -= share;
    return share;
  });
}
