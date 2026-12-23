// Flow runner: entry conditions, the rows a record-triggered flow starts for: its conditions or its formula, evaluated on `$Record`, and whether the record must have changed to meet them.

import { childText, type FlowDefinition, type XmlNode } from '@napex/mirror';
import { boolean, double, findField, NotImplementedError, parseFilterLogic, sobjectOf, string, type ApexObject, type FilterOps, type FlowServices, type NativeContext, type RecordFlowRow, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { blank, equality, number } from './conditions.ts';
import { flowFieldValue } from './references.ts';

/** Whether a flow starts for a row. */
export interface EntryConditions {
  admits(ctx: NativeContext, services: FlowServices, object: SObjectDescribe, row: RecordFlowRow): boolean;
}

/** What a test reads: the record as `$Record`, the stored row as `$Record__Prior` (none on an insert). */
interface Env {
  ctx: NativeContext;
  services: FlowServices;
  object: SObjectDescribe;
  what: string;
  record: ApexObject;
  prior: ApexObject | undefined;
}

type Test = (env: Env) => boolean;

/** A condition's right-hand value; undefined for a kind of value not built. */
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

/** One condition's field, read from `$Record` or `$Record__Prior`, and its gap for a pair of values it cannot compare. */
interface Operand {
  read(record: ApexObject): Value;
  gap(detail: string): NotImplementedError;
}

/**
 * The operators built, with the kinds of value each takes; any other raises its gap when the flow is considered. Conditions are
 * compared as conditions, never as a formula: an active entry formula comparing a bare picklist does not even deploy (case triggers/048).
 * - EqualTo and NotEqualTo as a Decision's (`equality`): a text or a picklist ignores case; a null field meets EqualTo never and
 *   NotEqualTo always (cases triggers/041, 048, 052).
 * - Contains on a text: the field has the value inside it, without regard to case; a null field meets it never (case triggers/054).
 * - GreaterThan on numbers; a null field meets it never (case triggers/041).
 * - IsChanged: the field differs from `$Record__Prior` by Apex `==`, so a text changed only in case is not changed; on an insert
 *   nothing is. IsNull: null, which an empty text is too (case triggers/047).
 */
const OPERATORS: Record<string, { values: readonly string[]; test(env: Env, field: Operand, right: Value): boolean }> = {
  EqualTo: {
    values: ['stringValue', 'numberValue', 'booleanValue'],
    test: (env, field, right) => equality('EqualTo', field.read(env.record), right, field.gap),
  },
  NotEqualTo: {
    values: ['stringValue', 'numberValue', 'booleanValue'],
    test: (env, field, right) => equality('NotEqualTo', field.read(env.record), right, field.gap),
  },
  Contains: {
    values: ['stringValue'],
    test(env, field, right) {
      const l = field.read(env.record);
      if (l === null) return false;
      if (l.t !== 'String') throw field.gap(`a ${l.t}`);
      return l.v.toLowerCase().includes((right as { v: string }).v.toLowerCase());
    },
  },
  GreaterThan: {
    values: ['numberValue'],
    test(env, field, right) {
      const l = field.read(env.record);
      if (l === null) return false;
      const ln = number(l);
      if (ln === undefined) throw field.gap(`a ${l.t}`);
      return ln > number(right)!;
    },
  },
  IsChanged: {
    values: ['booleanValue'],
    test(env, field, right) {
      const v = field.read(env.record);
      return (!!env.prior && !env.ctx.equals(v, field.read(env.prior))) === (right?.t === 'Boolean' && right.v);
    },
  },
  IsNull: {
    values: ['booleanValue'],
    test: (env, field, right) => blank(field.read(env.record)) === (right?.t === 'Boolean' && right.v),
  },
};

/** One condition as a test, or the reason it is not built. */
function compileFilter(filter: XmlNode, n: number): Test | { gap: string } {
  const name = childText(filter, 'field') ?? '';
  const operator = childText(filter, 'operator') ?? '';
  const value = filter.children.find((c) => c.name === 'value')?.children[0];
  const op = OPERATORS[operator];
  if (!op) return { gap: `condition ${n}, operator ${operator}` };
  const right = op.values.includes(value?.name ?? '') ? literal(value) : undefined;
  if (right === undefined) return { gap: `condition ${n}, operator ${operator} with a value of ${value?.name ?? 'no kind'}` };
  return (env) => {
    const f = findField(env.object, name);
    if (!f) throw new NotImplementedError(`${env.what}: condition ${n}, a field ${name} the object ${env.object.name} lacks`, env.ctx.loc);
    const operand: Operand = {
      read: (record) => flowFieldValue(sobjectOf(record)!, f),
      gap: (detail) => new NotImplementedError(`${env.what}: condition ${n}, operator ${operator} on ${detail}`, env.ctx.loc),
    };
    return op.test(env, operand, right);
  };
}

/** An entry formula over `$Record` as a test: true when it gives true. */
function formulaTest(expression: string): Test {
  return ({ ctx, services, object, what, record, prior }) => {
    const v = services.evaluateFormula(ctx, { object, expression, type: 'boolean', record, ...(prior && { prior }), what });
    return v?.t === 'Boolean' && v.v;
  };
}

/** Custom logic over the tests, a number being the condition at that place; it runs no more of them than the answer needs. */
const combine = (tests: Test[]): FilterOps<Test> => ({
  item: (i) => tests[i]!,
  not: (a) => (env) => !a(env),
  and: (a, b) => (env) => a(env) && b(env),
  or: (a, b) => (env) => a(env) || b(env),
});

/** The test of the conditions, or the reason they cannot be one. */
function entryTest(start: FlowDefinition['start']): Test | { gap: string } {
  const tests: Test[] = [];
  for (const [i, f] of start.filters.entries()) {
    const t = compileFilter(f, i + 1);
    if ('gap' in t) return t;
    tests.push(t);
  }
  const logic = (start.filterLogic ?? 'and').trim();
  if (/^and$/i.test(logic)) return (env) => tests.every((t) => t(env));
  if (/^or$/i.test(logic)) return (env) => tests.some((t) => t(env));
  return parseFilterLogic(logic, tests.length)?.(combine(tests)) ?? { gap: `condition logic ${logic}` };
}

/**
 * The entry of a flow, from its `start`: null for a flow with no conditions, which starts for every row of its trigger type. A flow
 * whose conditions are not built compiles to an entry that raises its gap, naming the flow, when the flow is considered for a row.
 */
export function compileEntry(def: FlowDefinition): EntryConditions | null {
  const { start } = def;
  const formula = childText(start.node, 'filterFormula');
  const logic = start.filterLogic;
  if (formula === undefined && !start.filters.length && (logic === undefined || logic === 'no_conditions')) return null;
  const test = formula !== undefined ? formulaTest(formula) : entryTest(start);
  const what = `flow ${def.name}, its entry conditions`;
  if ('gap' in test) {
    return { admits: (ctx) => { throw new NotImplementedError(`${what}: ${test.gap}`, ctx.loc); } };
  }
  const requireChanged = childText(start.node, 'doesRequireRecordChangedToMeetCriteria') === 'true';
  return {
    admits(ctx, services, object, row) {
      const holds = (record: ApexObject) => test({ ctx, services, object, what, record, prior: row.prior });
      if (!holds(row.record)) return false;
      // "Only when a record is updated to meet the condition requirements": not when it met them before.
      return !(requireChanged && row.prior && holds(row.prior));
    },
  };
}
