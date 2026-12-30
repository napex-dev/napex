// Flow runner: the `<filters>` of a record element (Get Records, Update Records) as the WHERE condition of a query, with the values read from the interview when it runs (cases dml/170, 171, 239).

import { childText, childrenNamed, type FlowElement } from '@napex/schema';
import type { QueryCondition, QueryOp } from '@napex/apex-model';
import type { Build, Frame, Read } from '../../running/compiled.ts';
import { flowGap } from '../../running/gap.ts';
import type { Join } from '../../resources/conditions.ts';
import { compileOperand } from '../../resources/references.ts';

const OPERATORS: Record<string, QueryOp> = { EqualTo: '=', NotEqualTo: '!=', GreaterThan: '>', GreaterThanOrEqualTo: '>=', LessThan: '<', LessThanOrEqualTo: '<=' };

export interface Filter {
  field: string;
  operator: string;
  read: Read;
}

export function compileFilters(b: Build, el: FlowElement): Filter[] {
  return childrenNamed(el.node, 'filters').map((f) => ({
    field: childText(f, 'field') ?? '',
    operator: childText(f, 'operator') ?? '',
    read: compileOperand(b, el.name, f.children.find((c) => c.name === 'value')),
  }));
}

export const filterLogicOf = (el: FlowElement): string => (childText(el.node, 'filterLogic') ?? 'and').trim();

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
