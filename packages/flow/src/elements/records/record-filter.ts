// Flow runner: the `<filters>` of a record element (Get Records, Update Records) as the WHERE condition of a query, with the values read from the interview when it runs (cases dml/170, 171, 239, 1184-1189).

import { childText, childrenNamed, type FlowElement, type XmlNode } from '@napex/schema';
import { findField, type QueryCondition, type QueryOp, type SObjectDescribe } from '@napex/apex-model';
import type { Build, Frame, Read } from '../../running/compiled.ts';
import { flowGap } from '../../running/gap.ts';
import type { Join } from '../../resources/conditions.ts';
import { compileValue } from '../../resources/references.ts';
import { LIST_AND_TEXT_FILTERS, negatable, type Compared, type Source } from './list-and-text-filters.ts';

const OPERATORS: Record<string, QueryOp> = { EqualTo: '=', NotEqualTo: '!=', GreaterThan: '>', GreaterThanOrEqualTo: '>=', LessThan: '<', LessThanOrEqualTo: '<=' };

export interface Filter {
  field: string;
  operator: string;
  read: Read;
  source: Source;
}

function sourceOf(b: Build, value: XmlNode | undefined): Source {
  const given = value?.children[0];
  if (!given) return 'unknown';
  if (given.name !== 'elementReference') return 'single';
  const variable = [...b.def.variables.values()].find((v) => v.name.toLowerCase() === given.text.toLowerCase());
  if (!variable) return 'unknown';
  return variable.isCollection ? 'collection' : 'single';
}

export function compileFilters(b: Build, el: FlowElement): Filter[] {
  return childrenNamed(el.node, 'filters').map((f) => {
    const value = f.children.find((c) => c.name === 'value');
    return { field: childText(f, 'field') ?? '', operator: childText(f, 'operator') ?? '', read: compileValue(b, el.name, value), source: sourceOf(b, value) };
  });
}

export const filterLogicOf = (el: FlowElement): string => (childText(el.node, 'filterLogic') ?? 'and').trim();

function comparedBy(fr: Frame, element: string, object: SObjectDescribe, f: Filter): Compared {
  const value = f.read(fr);
  if (f.operator === 'IsNull') return negatable({ kind: 'compare', path: [f.field], op: value?.t === 'Boolean' && !value.v ? '!=' : '=', value: null });
  const op = OPERATORS[f.operator];
  if (op) return negatable({ kind: 'compare', path: [f.field], op, value });
  const filter = Object.hasOwn(LIST_AND_TEXT_FILTERS, f.operator) ? LIST_AND_TEXT_FILTERS[f.operator] : undefined;
  if (!filter) throw flowGap(fr, element, `filter operator ${f.operator}`);
  const gap = (detail: string) => flowGap(fr, element, `filter operator ${f.operator} ${detail}`);
  const field = findField(object, f.field);
  if (!field) throw gap(`on ${f.field}, a field ${object.name} does not have`);
  return filter({ fr, field, value, source: f.source, gap });
}

const joinedBy = (kind: 'and' | 'or', items: Compared[]): Compared => ({
  met: () => ({ kind, items: items.map((c) => c.met()) }),
  unmet: () => ({ kind: kind === 'and' ? 'or' : 'and', items: items.map((c) => c.unmet()) }),
});

export function conditionOf(fr: Frame, element: string, object: SObjectDescribe, filters: Filter[], join: Join): QueryCondition | undefined {
  const items = filters.map((f) => comparedBy(fr, element, object, f));
  if (!items.length) return undefined;
  if (typeof join === 'string') return joinedBy(join, items).met();
  return join<Compared>({
    item: (i) => items[i]!,
    not: (c) => ({ met: c.unmet, unmet: c.met }),
    and: (a, b) => joinedBy('and', [a, b]),
    or: (a, b) => joinedBy('or', [a, b]),
  }).met();
}
