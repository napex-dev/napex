// Flow runner: the `<filters>` of a record element (Get Records, Update Records) as the WHERE condition of a query, with the values read from the interview when it runs (cases dml/170, 171, 239).

import { childText, childrenNamed, type FlowElement } from '@napex/mirror';
import { parseFilterLogic, type FilterLogic, type QueryCondition, type QueryOp } from '@napex/plugin-api';
import type { Build } from './compile.ts';
import type { Frame } from './compiled.ts';
import { flowGap } from './gap.ts';
import { compileValue, type Read } from './references.ts';

const OPERATORS: Record<string, QueryOp> = { EqualTo: '=', NotEqualTo: '!=', GreaterThan: '>', GreaterThanOrEqualTo: '>=', LessThan: '<', LessThanOrEqualTo: '<=' };

export interface Filter {
  field: string;
  operator: string;
  read: Read;
}

/** The element's filters, each with the closure that reads its value. */
export function compileFilters(b: Build, el: FlowElement): Filter[] {
  return childrenNamed(el.node, 'filters').map((f) => ({
    field: childText(f, 'field') ?? '',
    operator: childText(f, 'operator') ?? '',
    read: compileValue(b, el.name, f.children.find((c) => c.name === 'value')),
  }));
}

/** The element's `filterLogic`: `and`, `or`, `no_conditions` or a custom logic (`1 AND (2 OR 3)`, case dml/260, 261). */
export const filterLogicOf = (el: FlowElement): string => (childText(el.node, 'filterLogic') ?? 'and').trim();

/** How an element joins its filters: all, any, or its custom logic. */
export type Join = 'and' | 'or' | FilterLogic;

/** The join a `filterLogic` over that many filters means; undefined for a custom logic that cannot be read, which the element raises as its gap. */
export function joinOf(logic: string, filters: number): Join | undefined {
  if (logic === 'and' || logic === 'no_conditions') return 'and';
  return logic === 'or' ? 'or' : parseFilterLogic(logic, filters);
}

/** The filters joined, read now; undefined for no filter. An operator that is not built raises its gap. */
export function conditionOf(fr: Frame, element: string, filters: Filter[], join: Join): QueryCondition | undefined {
  const items: QueryCondition[] = filters.map((f): QueryCondition => {
    const value = f.read(fr);
    if (f.operator === 'IsNull') return { kind: 'compare', path: [f.field], op: value?.t === 'Boolean' && !value.v ? '!=' : '=', value: null };
    const op = OPERATORS[f.operator];
    if (!op) throw flowGap(fr, element, `filter operator ${f.operator}`);
    return { kind: 'compare', path: [f.field], op, value };
  });
  if (!items.length) return undefined;
  if (typeof join === 'string') return { kind: join, items };
  return join<QueryCondition>({
    item: (i) => items[i]!,
    not: (item) => ({ kind: 'not', item }),
    and: (a, b) => ({ kind: 'and', items: [a, b] }),
    or: (a, b) => ({ kind: 'or', items: [a, b] }),
  });
}
