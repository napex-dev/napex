// Flow runner: entry conditions, the rows a record-triggered flow starts for: its conditions or its formula, evaluated on `$Record`, and whether the record must have changed to meet them.

import { childText, type XmlNode } from '@napex/schema';
import { feature, safeToShow, referenceName, type Feature, boolean, double, findField, isGivenToFormula, NotImplementedError, sobjectOf, string, type ApexObject, type SObjectDescribe, type Value } from '@napex/apex-model';
import { isChanged, joined, joinOf, OPERATORS } from '../resources/conditions.ts';
import { flowFieldValue } from '../resources/references.ts';
import { resolveReference } from '../resources/flow-reference.ts';
import { MERGE_FIELD } from '../resources/resources.ts';
import type { Build, EntryConditions } from './compiled.ts';
import type { FlowHost } from './host.ts';

interface Env {
  host: FlowHost;
  object: SObjectDescribe;
  what: string;
  record: ApexObject;
  prior: ApexObject | undefined;
}

type Test = (env: Env) => boolean;

function literal(lit: XmlNode | undefined): Value | undefined {
  switch (lit?.name) {
    case 'stringValue':
      return string(lit.text);
    case 'numberValue':
      return double(Number(lit.text));
    case 'booleanValue':
      return boolean(lit.text === 'true');
    default:
      return undefined;
  }
}

const LITERALS: Record<string, readonly string[]> = {
  EqualTo: ['stringValue', 'numberValue', 'booleanValue'],
  NotEqualTo: ['stringValue', 'numberValue', 'booleanValue'],
  Contains: ['stringValue'],
  StartsWith: ['stringValue'],
  EndsWith: ['stringValue'],
  In: ['stringValue'],
  NotIn: ['stringValue'],
  GreaterThan: ['numberValue'],
  GreaterThanOrEqualTo: ['numberValue'],
  LessThan: ['numberValue'],
  LessThanOrEqualTo: ['numberValue'],
  IsChanged: ['booleanValue'],
  IsNull: ['booleanValue'],
};

const TEXT_TYPES: readonly string[] = ['string', 'picklist', 'email', 'phone', 'url', 'textarea'];

const RECORDED_FIELD_TYPES: Readonly<Record<string, readonly string[]>> = {
  StartsWith: [...TEXT_TYPES, 'multipicklist', 'reference', 'id'],
  EndsWith: [...TEXT_TYPES, 'multipicklist', 'reference', 'id'],
  In: TEXT_TYPES,
  NotIn: TEXT_TYPES,
};

const ORDERED: ReadonlySet<string> = new Set(['GreaterThan', 'GreaterThanOrEqualTo', 'LessThan', 'LessThanOrEqualTo']);

const ENTRY = 'entry conditions';

function stopsAt(b: Build, reason: Feature): Test {
  b.gap(ENTRY, reason);
  return ({ host, what }) => {
    throw new NotImplementedError(`${what}: ${reason.text}`, host.loc);
  };
}

function compileFilter(b: Build, filter: XmlNode, n: number): Test {
  const name = childText(filter, 'field') ?? '';
  const operator = childText(filter, 'operator') ?? '';
  const value = filter.children.find((c) => c.name === 'value')?.children[0];
  if (!Object.hasOwn(LITERALS, operator)) return stopsAt(b, feature`condition ${n}, operator ${safeToShow(operator)}`);
  const right = LITERALS[operator]!.includes(value?.name ?? '') ? literal(value) : undefined;
  if (right === undefined) return stopsAt(b, feature`condition ${n}, operator ${safeToShow(operator)} with a value of ${safeToShow(value?.name ?? 'no kind')}`);
  return ({ host, object, what, record, prior }) => {
    const f = findField(object, name);
    if (!f) throw new NotImplementedError(`${what}: condition ${n}, a field ${name} the object ${object.name} lacks`, host.loc);
    if (RECORDED_FIELD_TYPES[operator]?.includes(f.type) === false) throw new NotImplementedError(`${what}: condition ${n}, operator ${operator} on a field of the type ${f.type}`, host.loc);
    const read = (of: ApexObject) => flowFieldValue(sobjectOf(of)!, f);
    const now = read(record);
    if (operator === 'IsChanged') return isChanged(host, !!prior, now, () => read(prior!), (right as { v: boolean }).v);
    if (operator === 'In' || operator === 'NotIn') return operator === 'NotIn';
    if (now === null && ORDERED.has(operator)) return false;
    return OPERATORS[operator]!(now, right, (detail) => new NotImplementedError(`${what}: condition ${n}, operator ${operator} ${detail}`, host.loc));
  };
}

function noteUnreadGlobals(b: Build, expression: string, seen: readonly string[] = []): void {
  for (const [, ref = ''] of expression.matchAll(MERGE_FIELD)) {
    const reference = resolveReference(b.def, ref);
    const lower = reference.head.toLowerCase();
    if (reference.kind === 'formula' && !reference.path.length && !seen.includes(lower)) noteUnreadGlobals(b, reference.formula.expression, [...seen, lower]);
    else if (reference.kind === 'global' && !isGivenToFormula(ref, true)) b.gap(ENTRY, feature`the formula reading ${referenceName(ref)}`);
  }
}

function formulaTest(b: Build, expression: string): Test {
  noteUnreadGlobals(b, expression);
  return ({ host, object, what, record, prior }) => {
    const v = host.evaluateFormula({ object, expression, type: 'boolean', record, ...(prior && { prior }), entry: true, what });
    return v?.t === 'Boolean' && v.v;
  };
}

function entryTest(b: Build): Test {
  const { start } = b.def;
  const tests = start.filters.map((f, i) => compileFilter(b, f, i + 1));
  const logic = (start.filterLogic ?? 'and').trim();
  const join = joinOf(logic, tests.length);
  return join ? joined(join, tests) : stopsAt(b, feature`condition logic ${logic}`);
}

export function compileEntry(b: Build): EntryConditions | null {
  const { def } = b;
  const { start } = def;
  const formula = childText(start.node, 'filterFormula');
  const logic = start.filterLogic;
  if (formula === undefined && !start.filters.length && (logic === undefined || logic === 'no_conditions')) return null;
  const test = formula !== undefined ? formulaTest(b, formula) : entryTest(b);
  const what = `flow ${def.name}, its entry conditions`;
  const requireChanged = childText(start.node, 'doesRequireRecordChangedToMeetCriteria') === 'true';
  return {
    admits(host, object, row) {
      const holds = (record: ApexObject) => test({ host, object, what, record, prior: row.prior });
      if (!holds(row.record)) return false;
      return !(requireChanged && row.prior && holds(row.prior));
    },
  };
}
