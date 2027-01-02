// Flow runner: the one operator table and the one join of conditions. Decisions build their tests over the frame here (cases dml/171, 1014), entry conditions and record filters build on the same two.

import { childText, childrenNamed, type XmlNode } from '@napex/schema';
import { feature, safeToShow, referenceName, MS_PER_DAY, parseFilterLogic, temporalOf, type FilterLogic, type Value } from '@napex/apex-model';
import { isCollection, itemsOf } from './collections.ts';
import { numberText } from './number-text.ts';
import type { Build, Frame } from '../running/compiled.ts';
import type { FlowHost } from '../running/host.ts';
import { flowGap } from '../running/gap.ts';
import { compileFailedCreatorName } from './created-id.ts';
import { compileRead, compileValue } from './references.ts';
import { findsFirstRecord, resolveReference, resourceNamed } from './flow-reference.ts';
import { compileComparedValue } from './constants.ts';

export type Test = (fr: Frame) => boolean;

const number = (v: Value): number | undefined => (v?.t === 'Integer' || v?.t === 'Double' ? v.v : v?.t === 'Long' ? Number(v.v) : v?.t === 'Decimal' ? v.v.toNumber() : undefined);

const blank = (v: Value): boolean => v === null || (v.t === 'String' && v.v === '');

function measure(v: NonNullable<Value>): { unit: 'number' | 'instant'; at: number } | undefined {
  const n = number(v);
  if (n !== undefined) return { unit: 'number', at: n };
  const time = temporalOf(v);
  if (time?.kind === 'Date') return { unit: 'instant', at: time.key * MS_PER_DAY };
  return time?.kind === 'Datetime' ? { unit: 'instant', at: time.key } : undefined;
}

type Gap = (detail: string) => Error;
export type Operator = (left: Value, right: Value, gap: Gap) => boolean;

function equality(l: Value, r: Value, gap: Gap): boolean {
  if (l === null || r === null) return l === null && r === null;
  const [lm, rm] = [measure(l), measure(r)];
  if (lm && rm && lm.unit === rm.unit) return lm.at === rm.at;
  if (l.t === 'String' && r.t === 'String') return l.v.toLowerCase() === r.v.toLowerCase();
  if (l.t === 'Boolean' && r.t === 'Boolean') return l.v === r.v;
  throw gap(`on a ${l.t} and a ${r.t}`);
}

const ordered = (holds: (difference: number) => boolean): Operator => (l, r, gap) => {
  const [lm, rm] = [l, r].map((v) => (v === null ? null : measure(v)));
  if (lm === undefined || rm === undefined || (lm && rm && lm.unit !== rm.unit)) throw gap(`on a ${[l, r].flatMap((v) => (v === null || number(v) !== undefined ? [] : [v.t])).join(' and a ')}`);
  if (lm && rm) return holds(lm.at - rm.at);
  return holds(Number(!!lm) - Number(!!rm));
};

function wanted(r: Value, gap: Gap): boolean {
  if (r?.t !== 'Boolean') throw gap(`with a ${r?.t ?? 'null'}`);
  return r.v;
}

function comparedText(v: NonNullable<Value>, gap: Gap): string {
  if (v.t === 'String') return v.v;
  if (v.t === 'Boolean') return String(v.v);
  if (number(v) !== undefined) {
    const text = numberText(v);
    if (text === undefined) throw gap(`with the number ${String(v.v)}, whose text no recording gives`);
    return text;
  }
  const time = temporalOf(v);
  if (time?.kind === 'Date') return new Date(time.key * MS_PER_DAY).toISOString().slice(0, 10);
  if (time?.kind === 'Datetime') return new Date(time.key).toISOString().replace(/\.\d+Z$/, 'Z');
  throw gap(`with a ${time?.kind ?? v.t}`);
}

const textTest = (holds: (text: string, part: string) => boolean): Operator => (l, r, gap) => {
  if (l === null || r === null) return false;
  if (l.t !== 'String') throw gap(`on a ${l.t}`);
  return holds(l.v.toLowerCase(), comparedText(r, gap).toLowerCase());
};

const COMPARES_TEXT: ReadonlySet<string> = new Set(['StartsWith', 'EndsWith']);
const SEARCHES_TEXT: ReadonlySet<string> = new Set([...COMPARES_TEXT, 'Contains']);

export const OPERATORS: Record<string, Operator> = {
  EqualTo: equality,
  NotEqualTo: (l, r, gap) => !equality(l, r, gap),
  Contains(l, r, gap) {
    if (l === null || r === null) return false;
    if (l.t === 'String' && r.t === 'String') return l.v.toLowerCase().includes(r.v.toLowerCase());
    throw gap(`on a ${[l, r].filter((v) => v.t !== 'String').map((v) => v.t).join(' and a ')}`);
  },
  StartsWith: textTest((text, part) => text.startsWith(part)),
  EndsWith: textTest((text, part) => text.endsWith(part)),
  GreaterThan: ordered((c) => c > 0),
  GreaterThanOrEqualTo: ordered((c) => c >= 0),
  LessThan: ordered((c) => c < 0),
  LessThanOrEqualTo: ordered((c) => c <= 0),
  IsNull: (l, r, gap) => blank(l) === wanted(r, gap),
  IsEmpty(l, r, gap) {
    if (l !== null && !isCollection(l)) throw gap(`on a ${l.t}`);
    return r !== null && (itemsOf(l).length === 0) === wanted(r, gap);
  },
  IsBlank(l, r, gap) {
    const expected = wanted(r, gap);
    if (l !== null && l.t !== 'String' && l.t !== 'Boolean' && measure(l)?.unit !== 'instant') throw gap(`on a ${l.t}`);
    return (l === null || (l.t === 'String' && l.v.trim() === '')) === expected;
  },
};

export function isChanged(host: FlowHost, hasPrior: boolean, now: Value, before: () => Value, expected: boolean): boolean {
  return (hasPrior && !host.equals(now, before())) === expected;
}

export type Join = 'and' | 'or' | FilterLogic;

export function joinOf(logic: string, conditions: number): Join | undefined {
  const word = logic.toLowerCase();
  if (word === 'and' || word === 'no_conditions') return 'and';
  return word === 'or' ? 'or' : parseFilterLogic(logic, conditions);
}

export function joined<E>(join: Join, tests: ((over: E) => boolean)[]): (over: E) => boolean {
  if (join === 'and') return (over) => tests.every((t) => t(over));
  if (join === 'or') return (over) => tests.some((t) => t(over));
  return join<(over: E) => boolean>({
    item: (i) => tests[i]!,
    not: (a) => (over) => !a(over),
    and: (a, b) => (over) => a(over) && b(over),
    or: (a, b) => (over) => a(over) || b(over),
  });
}

function isFoundCollection(b: Build, reference: string): boolean {
  const resource = resourceNamed(b.def, reference);
  return resource?.kind === 'found records' && !findsFirstRecord(resource.element);
}

function compileCondition(b: Build, element: string, node: XmlNode): Test {
  const leftName = childText(node, 'leftValueReference') ?? '';
  const left = compileRead(b, element, leftName);
  const operator = childText(node, 'operator') ?? '';
  const rightNode = node.children.find((c) => c.name === 'rightValue');
  const right = (COMPARES_TEXT.has(operator) ? compileComparedValue : compileValue)(b, element, rightNode);
  const failedCreate = SEARCHES_TEXT.has(operator) ? compileFailedCreatorName(b, [leftName, (rightNode && childText(rightNode, 'elementReference')) ?? '']) : undefined;
  const found = operator === 'IsNull' && isFoundCollection(b, leftName);
  if (operator === 'IsChanged') return compileIsChanged(b, element, leftName, left, right);
  const test = Object.hasOwn(OPERATORS, operator) ? OPERATORS[operator] : undefined;
  if (!test) return b.gap(element, feature`condition ${safeToShow(operator)}`);
  return (fr) => {
    const gap = (detail: string) => flowGap(fr, element, `condition ${operator} ${detail}`);
    const failed = failedCreate?.(fr);
    if (failed) throw gap(`on the record that ${failed} failed to create`);
    const l = left(fr);
    return test(found && itemsOf(l).length === 0 ? null : l, right(fr), gap);
  };
}

function compileIsChanged(b: Build, element: string, reference: string, current: (fr: Frame) => Value, right: (fr: Frame) => Value): Test {
  const resolved = resolveReference(b.def, reference);
  const [field] = resolved.path;
  if (resolved.kind !== 'global' || resolved.global !== '$record' || !field || resolved.path.length > 1) return b.gap(element, feature`condition IsChanged on ${referenceName(reference)}`);
  const stored = compileRead(b, element, `$Record__Prior.${field}`);
  return (fr) => {
    const r = right(fr);
    if (r?.t !== 'Boolean') throw flowGap(fr, element, `condition IsChanged with a ${r?.t ?? 'null'}`);
    return isChanged(fr.host, !!fr.prior, current(fr), () => stored(fr), r.v);
  };
}

export function compileConditions(b: Build, element: string, rule: XmlNode): Test {
  const tests = childrenNamed(rule, 'conditions').map((c) => compileCondition(b, element, c));
  const logic = childText(rule, 'conditionLogic') ?? 'and';
  const join = joinOf(logic, tests.length);
  return join ? joined(join, tests) : b.gap(element, feature`condition logic ${logic}`);
}
