// A SOQL query as the query engine gets it (docs/explanation/design/data.md): parsed, with its
// bind variables already evaluated. Inline SOQL and Database.query both
// arrive in this shape; the stdlib's engine runs it against the org store.

import type { Value } from './values.ts';

export interface Query {
  /** The object queried, as written. */
  from: string;
  /** The parent paths FROM joins after the object; each must be one the object has (case soql/240). */
  joins?: { written: string; path: string[] }[];
  select: QuerySelect[];
  where?: QueryCondition;
  /** `fn` orders by an aggregate of the path: `ORDER BY SUM(Amount)`. */
  orderBy: { path: string[]; desc: boolean; nullsLast: boolean; fn?: AggregateFn }[];
  /** GROUP BY: the field paths, which make this an aggregate query (cases soql/051-054). */
  groupBy?: string[][];
  /** GROUP BY ROLLUP(..) or CUBE(..): a group per subset of the fields, the others null (cases soql/210-213). */
  grouping?: 'rollup' | 'cube';
  /** HAVING: a condition on groups; its comparisons name an aggregate (`fn`) or a grouped field. */
  having?: QueryCondition;
  limit?: number;
  offset?: number;
  /** ALL ROWS: records in the recycle bin are read too. */
  allRows?: true;
  /** WITH SYSTEM_MODE: none of the running user's permissions is checked (cases tests/Tst_FieldAccess). */
  mode?: 'system';
  /** WITH USER_MODE: checked as any user's, an administrator's included (docs/explanation/design/access.md). */
  userMode?: true;
  /** WITH SECURITY_ENFORCED: object and field permissions are checked, in a class of any API version (case tests/Tst_ApiVersionAccess). */
  securityEnforced?: true;
}

/** A field path (`Account.Name`), `COUNT()`, or a child subquery (its `from` is the relationship name). */
export type QuerySelect =
  /** `toLabel(Type)`: the picklist's label for the value. */
  /** `FORMAT(Amount) Amt`: the value as text in the user's locale, as a column under the alias (case tests/Tst_SoqlFormat). */
  | { kind: 'field'; path: string[]; alias?: string; toLabel?: true; format?: true }
  | { kind: 'count' }
  /** `SUM(Amount) total`: an aggregate of a field path, with its alias if it has one. */
  | { kind: 'aggregate'; fn: AggregateFn; path: string[]; alias?: string }
  | { kind: 'children'; query: Query }
  /** `TYPEOF What WHEN Account THEN Name ELSE Id END`: the fields to read from a parent, by the type it is. */
  | { kind: 'typeof'; path: string[]; whens: { type: string; fields: string[][] }[]; else?: string[][] };

export type AggregateFn = 'count' | 'count_distinct' | 'sum' | 'avg' | 'min' | 'max' | 'grouping';

/** Snapshot the clock for the whole query. The engine resolves midnight in the running user's zone. */
export type QueryOperand = Value | Value[] | { t: 'LastNDays'; days: number; now: number } | { t: 'Period'; name: string; unit: 'day' | 'week' | 'month' | 'quarter' | 'year'; from: number; to: number; now: number };

export type QueryCondition =
  | { kind: 'and' | 'or'; items: QueryCondition[] }
  | { kind: 'not'; item: QueryCondition }
  /** `IN` and `NOT IN` compare with a list; every other operator with one value. */
  | { kind: 'compare'; path: string[]; op: QueryOp; value: QueryOperand; fn?: AggregateFn; /** The value is written in the query, not a bind. */ literal?: true; /** `toLabel(Type) = ..`: the label is compared. */ toLabel?: true; /** The value is a date or datetime literal; the field must be of its type. */ temporalLiteral?: 'date' | 'datetime' };

export type QueryOp = '=' | '!=' | '<' | '>' | '<=' | '>=' | 'like' | 'in' | 'not in' | 'includes' | 'excludes';

/** The comparisons of a WHERE that is one comparison or an AND of them; anything else as itself, for the caller to refuse. */
export function conjunction(c: QueryCondition | undefined): QueryCondition[] {
  if (!c) return [];
  return c.kind === 'and' ? c.items.flatMap(conjunction) : [c];
}
