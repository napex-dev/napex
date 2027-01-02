// A SOQL query as the query engine gets it, inline or Database.query: parsed, with its bind variables already evaluated (docs/explanation/design/data.md).
import type { Value } from './values.ts';

export interface Query {
  from: string;
  joins?: { written: string; path: string[] }[];
  select: QuerySelect[];
  where?: QueryCondition;
  orderBy: { path: string[]; desc: boolean; nullsLast: boolean; fn?: AggregateFn }[];
  groupBy?: string[][];
  grouping?: 'rollup' | 'cube';
  having?: QueryCondition;
  limit?: number;
  offset?: number;
  allRows?: true;
  mode?: 'system';
  userMode?: true;
  securityEnforced?: true;
  forUpdate?: true;
}

export type QuerySelect =
  | { kind: 'field'; path: string[]; alias?: string; toLabel?: true; format?: true }
  | { kind: 'count' }
  | { kind: 'aggregate'; fn: AggregateFn; path: string[]; alias?: string }
  | { kind: 'children'; query: Query }
  | { kind: 'typeof'; path: string[]; whens: { type: string; fields: string[][] }[]; else?: string[][] };

export type AggregateFn = 'count' | 'count_distinct' | 'sum' | 'avg' | 'min' | 'max' | 'grouping';

export type QueryOperand = Value | Value[] | { t: 'LastNDays'; days: number; now: number } | { t: 'Period'; name: string; unit: 'day' | 'week' | 'month' | 'quarter' | 'year'; from: number; to: number; now: number };

export type QueryCondition =
  | { kind: 'and' | 'or'; items: QueryCondition[] }
  | { kind: 'not'; item: QueryCondition }
  | { kind: 'compare'; path: string[]; op: QueryOp; value: QueryOperand; elementType?: string; semiJoin?: Query; fn?: AggregateFn; literal?: true; toLabel?: true; temporalLiteral?: 'date' | 'datetime' };

export type QueryOp = '=' | '!=' | '<' | '>' | '<=' | '>=' | 'like' | 'in' | 'not in' | 'includes' | 'excludes';

export const ORDERINGS: ReadonlySet<QueryOp> = new Set<QueryOp>(['<', '>', '<=', '>=']);

export const NOT_FOR_IDS = 'invalid operator on id field';

export const LIKE_FOR_TEXT = 'like operator only valid on string field';

export function conjunction(c: QueryCondition | undefined): QueryCondition[] {
  if (!c) return [];
  return c.kind === 'and' ? c.items.flatMap(conjunction) : [c];
}
