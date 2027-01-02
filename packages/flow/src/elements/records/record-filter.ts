// Flow runner: the `<filters>` of a record element (Get Records, Update Records) as the WHERE condition of a query, with the values read from the interview when it runs (cases dml/170, 171, 239, 1184-1213).

import { childText, childrenNamed, type FlowElement, type XmlNode } from '@napex/schema';
import { feature, safeToShow, findField, sobjectOf, windowStart, type QueryCondition, type QueryOp, type SObjectDescribe } from '@napex/apex-model';
import type { Build, Frame, Read } from '../../running/compiled.ts';
import type { RefusedQuery } from '../../running/fault.ts';
import { flowGap } from '../../running/gap.ts';
import type { Join } from '../../resources/conditions.ts';
import { compileTextConstant } from '../../resources/constants.ts';
import { variableNamed } from '../../resources/flow-reference.ts';
import { compileValue } from '../../resources/references.ts';
import { negatable, type Compared } from './compared.ts';
import { LIST_AND_TEXT_FILTERS, asWritten, isRefused, type Refused, type Source } from './list-and-text-filters.ts';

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
  const variable = variableNamed(b.def, given.text);
  if (!variable) return 'unknown';
  if (!variable.isCollection) return 'single';
  return variable.isInput ? 'input collection' : 'collection';
}

export function compileFilters(b: Build, el: FlowElement): Filter[] {
  return childrenNamed(el.node, 'filters').map((f) => {
    const value = f.children.find((c) => c.name === 'value');
    const operator = childText(f, 'operator') ?? '';
    const built = operator === 'IsNull' || Object.hasOwn(OPERATORS, operator) || Object.hasOwn(LIST_AND_TEXT_FILTERS, operator);
    const read = built ? (compileTextConstant(b, value) ?? compileValue(b, el.name, value)) : b.gap(el.name, feature`filter operator ${safeToShow(operator)}`);
    return { field: childText(f, 'field') ?? '', operator, read, source: sourceOf(b, value) };
  });
}

export const filterLogicOf = (el: FlowElement): string => (childText(el.node, 'filterLogic') ?? 'and').trim();

const filterGap = (fr: Frame, element: string, f: Filter) => (detail: string): Error => flowGap(fr, element, `filter operator ${f.operator} ${detail}`);

function comparedBy(fr: Frame, element: string, object: SObjectDescribe, f: Filter): Compared | Refused {
  const value = f.read(fr);
  if (f.operator === 'IsNull') return negatable({ kind: 'compare', path: [f.field], op: value?.t === 'Boolean' && !value.v ? '!=' : '=', value: null });
  const op = OPERATORS[f.operator];
  if (op && value?.t === 'Ref' && sobjectOf(value.v)) throw filterGap(fr, element, f)('with a record as its value');
  if (op) return negatable({ kind: 'compare', path: [f.field], op, value });
  const filter = Object.hasOwn(LIST_AND_TEXT_FILTERS, f.operator) ? LIST_AND_TEXT_FILTERS[f.operator] : undefined;
  if (!filter) throw flowGap(fr, element, `filter operator ${f.operator}`);
  const gap = filterGap(fr, element, f);
  const field = findField(object, f.field);
  if (!field) throw gap(`on ${f.field}, a field ${object.name} does not have`);
  return filter({ field, value, source: f.source, isKeyPrefix: (prefix) => !!fr.host.sobjectByKeyPrefix(prefix), gap });
}

const joinedBy = (kind: 'and' | 'or', items: Compared[]): Compared => ({
  met: (certainty) => ({ kind, items: items.map((c) => c.met(certainty)) }),
  unmet: (certainty) => ({ kind: kind === 'and' ? 'or' : 'and', items: items.map((c) => c.unmet(certainty)) }),
});

export interface Refusal {
  problem: string;
  hasText: boolean;
  written(): { condition: string; at: number; fields: string[] };
}

export interface Doubt {
  where: QueryCondition;
  gap(): Error;
}

export type Condition = { where?: QueryCondition; doubt?: Doubt } | { refusal: Refusal };

function doubtOf(fr: Frame, element: string, filters: Filter[], compared: Compared[], whole: Compared): Doubt | undefined {
  const at = compared.findIndex((c) => c.doubt);
  if (at < 0) return undefined;
  return {
    where: { kind: 'and', items: [whole.met('possibly'), { kind: 'not', item: whole.met('surely') }] },
    gap: () => filterGap(fr, element, filters[at]!)(compared[at]!.doubt!),
  };
}

function writtenBy(fr: Frame, element: string, f: Filter, compared: Compared | Refused): string {
  if (isRefused(compared) && compared.written) return compared.written();
  const value = f.read(fr);
  const gap = filterGap(fr, element, f);
  if (f.operator === 'EqualTo' && value?.t === 'String' && value.v) return `${f.field} = '${asWritten(value.v, gap)}'`;
  if (f.operator === 'IsNull' && value?.t === 'Boolean' && !value.v) return ` NOT (${f.field} = NULL )`;
  throw gap('beside a filter that faults');
}

function refusalOf(fr: Frame, element: string, filters: Filter[], compared: (Compared | Refused)[], join: Join): Refusal | undefined {
  const refused = compared.find(isRefused);
  if (!refused) return undefined;
  const written = () => {
    if (join !== 'and' || compared.length > 2 || compared.filter(isRefused).length > 1) throw flowGap(fr, element, 'the fault of a record filter beside others, but for one joined by AND');
    const texts = compared.map((c, i) => writtenBy(fr, element, filters[i]!, c));
    const before = compared.indexOf(refused) ? `(${texts[0]}) AND (` : '';
    const inner = texts.length === 1 ? texts[0]! : texts.map((text) => `(${text})`).join(' AND ');
    const at = '(('.length + (before.length || (texts.length > 1 ? 1 : 0));
    return { condition: `((${inner}))`, at, fields: filters.map((f) => f.field) };
  };
  return { problem: refused.problem, hasText: !!refused.written, written };
}

export function conditionOf(fr: Frame, element: string, object: SObjectDescribe, filters: Filter[], join: Join): Condition {
  const compared = filters.map((f) => comparedBy(fr, element, object, f));
  const refusal = refusalOf(fr, element, filters, compared, join);
  if (refusal) return { refusal };
  const items = compared.filter((c): c is Compared => !isRefused(c));
  if (!items.length) return {};
  const whole = typeof join === 'string' ? joinedBy(join, items) : join<Compared>({
    item: (i) => items[i]!,
    not: (c) => ({ met: c.unmet, unmet: c.met }),
    and: (a, b) => joinedBy('and', [a, b]),
    or: (a, b) => joinedBy('or', [a, b]),
  });
  const doubt = doubtOf(fr, element, filters, items, whole);
  return { where: whole.met('surely'), ...(doubt && { doubt }) };
}

export interface WrittenQuery {
  doing: RefusedQuery['doing'];
  object: string;
  selected(): string[];
  tail(): { text: string; ends: boolean };
}

export function refusedQuery(fr: Frame, element: string, refusal: Refusal, { doing, object, selected, tail }: WrittenQuery): RefusedQuery {
  const written = () => {
    const { condition, at, fields } = refusal.written();
    const listed = selected();
    const select = `SELECT ${[...new Set(['Id', ...listed, ...fields])].join(', ')}`;
    const lead = `${select} FROM ${object} WHERE `;
    const { text, ends } = tail();
    if (listed.length && windowStart(lead, lead.length + at) < select.length) throw flowGap(fr, element, 'the fault of a record filter that shows the fields of the query');
    return { text: `${lead}${condition}  ${text}`, at: lead.length + at, ends };
  };
  return { doing, hasText: refusal.hasText, problem: refusal.problem, written };
}
