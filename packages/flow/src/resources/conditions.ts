// Flow runner: the one operator table and the one join of conditions. Decisions build their tests over the frame here (cases dml/171, 1014), entry conditions and record filters build on the same two.

import { childText, childrenNamed, type XmlNode } from '@napex/schema';
import { MS_PER_DAY, parseFilterLogic, string, temporalOf, type FilterLogic, type Value } from '@napex/apex-model';
import { isCollection, itemsOf } from './collections.ts';
import type { Build, Frame, Read } from '../running/compiled.ts';
import type { FlowHost } from '../running/host.ts';
import { flowGap } from '../running/gap.ts';
import { compileRead, compileValue } from './references.ts';

export type Test = (fr: Frame) => boolean;

const number = (v: Value): number | undefined => (v?.t === 'Integer' || v?.t === 'Double' ? v.v : v?.t === 'Long' ? Number(v.v) : v?.t === 'Decimal' ? v.v.toNumber() : undefined);

const blank = (v: Value): boolean => v === null || (v.t === 'String' && v.v === '');

type Gap = (detail: string) => Error;
export type Operator = (left: Value, right: Value, gap: Gap) => boolean;

function equality(l: Value, r: Value, gap: Gap): boolean {
  if (l === null || r === null) return l === null && r === null;
  const [ln, rn] = [number(l), number(r)];
  if (ln !== undefined && rn !== undefined) return ln === rn;
  if (l.t === 'String' && r.t === 'String') return l.v.toLowerCase() === r.v.toLowerCase();
  if (l.t === 'Boolean' && r.t === 'Boolean') return l.v === r.v;
  throw gap(`on a ${l.t} and a ${r.t}`);
}

const ordered = (holds: (difference: number) => boolean): Operator => (l, r, gap) => {
  if (l === null || r === null) return false;
  const [ln, rn] = [number(l), number(r)];
  if (ln !== undefined && rn !== undefined) return holds(ln - rn);
  throw gap(`on a ${[l, r].filter((v) => number(v) === undefined).map((v) => v!.t).join(' and a ')}`);
};

function wanted(r: Value, gap: Gap): boolean {
  if (r?.t !== 'Boolean') throw gap(`with a ${r?.t ?? 'null'}`);
  return r.v;
}

function comparedText(v: NonNullable<Value>, gap: Gap): string {
  if (v.t === 'String') return v.v;
  if (v.t === 'Integer' || v.t === 'Boolean') return String(v.v);
  const written = v.t === 'Decimal' ? v.v.toString() : undefined;
  if (written !== undefined && !/e|\..*0$/i.test(written)) return written;
  const time = temporalOf(v);
  if (time?.kind === 'Date') return new Date(time.key * MS_PER_DAY).toISOString().slice(0, 10);
  if (time?.kind === 'Datetime' && time.key % 1000 === 0) return new Date(time.key).toISOString().replace('.000Z', 'Z');
  throw gap(`with ${written !== undefined ? `the number ${written}` : time?.kind === 'Datetime' ? 'a Datetime that has milliseconds' : `a ${time?.kind ?? v.t}`}`);
}

const textTest = (holds: (text: string, part: string) => boolean): Operator => (l, r, gap) => {
  if (l === null || r === null) return false;
  if (l.t !== 'String') throw gap(`on a ${l.t}`);
  return holds(l.v.toLowerCase(), comparedText(r, gap).toLowerCase());
};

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
    if (l !== null && l.t !== 'String' && l.t !== 'Boolean') throw gap(`on a ${l.t}`);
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
  const lower = reference.toLowerCase();
  const el = [...b.def.elements.values()].find((e) => e.name.toLowerCase() === lower);
  return el?.kind === 'recordLookups' && !childText(el.node, 'outputReference') && childText(el.node, 'getFirstRecordOnly') !== 'true';
}

function compileCompared(b: Build, element: string, node: XmlNode | undefined): Read {
  const value = compileValue(b, element, node);
  const named = node?.children[0];
  const slot = named?.name === 'elementReference' ? b.slotNamed(named.text.toLowerCase()) : undefined;
  return (fr) => {
    const v = value(fr);
    const given = slot === undefined ? undefined : fr.givenNumbers?.get(slot);
    return given && given.held === v ? string(given.written) : v;
  };
}

const TEXT_OPERATORS: readonly string[] = ['StartsWith', 'EndsWith'];

function compileCondition(b: Build, element: string, node: XmlNode): Test {
  const left = compileRead(b, element, childText(node, 'leftValueReference') ?? '');
  const operator = childText(node, 'operator') ?? '';
  const right = (TEXT_OPERATORS.includes(operator) ? compileCompared : compileValue)(b, element, node.children.find((c) => c.name === 'rightValue'));
  const found = operator === 'IsNull' && isFoundCollection(b, childText(node, 'leftValueReference') ?? '');
  if (operator === 'IsChanged') return compileIsChanged(b, element, childText(node, 'leftValueReference') ?? '', left, right);
  const test = Object.hasOwn(OPERATORS, operator) ? OPERATORS[operator] : undefined;
  return (fr) => {
    const gap = (detail: string) => flowGap(fr, element, `condition ${operator} ${detail}`);
    if (!test) throw flowGap(fr, element, `condition ${operator}`);
    const l = left(fr);
    return test(found && itemsOf(l).length === 0 ? null : l, right(fr), gap);
  };
}

function compileIsChanged(b: Build, element: string, reference: string, current: (fr: Frame) => Value, right: (fr: Frame) => Value): Test {
  const field = /^\$Record\.([^.]+)$/i.exec(reference)?.[1];
  if (!field) return (fr) => { throw flowGap(fr, element, `condition IsChanged on ${reference}`); };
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
  return join ? joined(join, tests) : (fr) => { throw flowGap(fr, element, `condition logic ${logic}`); };
}
