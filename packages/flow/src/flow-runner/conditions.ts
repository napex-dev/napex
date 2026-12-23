// Flow runner: conditions (`leftValueReference`, an operator, `rightValue`) as a test over the frame; the Decision element builds on them (case dml/171).

import { childText, childrenNamed, type XmlNode } from '@napex/mirror';
import type { Value } from '@napex/plugin-api';
import { itemsOf } from './collections.ts';
import type { Build } from './compile.ts';
import type { Frame } from './compiled.ts';
import { flowGap } from './gap.ts';
import { compileRead, compileValue } from './references.ts';

export type Test = (fr: Frame) => boolean;

export const number = (v: Value): number | undefined => (v?.t === 'Integer' || v?.t === 'Double' ? v.v : v?.t === 'Long' ? Number(v.v) : v?.t === 'Decimal' ? v.v.toNumber() : undefined);

/** Whether a value holds nothing: null, and for a text the empty one. */
export const blank = (v: Value): boolean => v === null || (v.t === 'String' && v.v === '');

const ORDER: Record<string, (c: number) => boolean> = {
  GreaterThan: (c) => c > 0,
  GreaterThanOrEqualTo: (c) => c >= 0,
  LessThan: (c) => c < 0,
  LessThanOrEqualTo: (c) => c <= 0,
};

/**
 * EqualTo and NotEqualTo of two values: a null equals only a null, whatever the other side's type, an empty text, 0 and false included
 * (case dml/244); two numbers, two texts (without regard to case, case dml/171) or two booleans compare; any other pair raises `gap`.
 */
export function equality(operator: 'EqualTo' | 'NotEqualTo', l: Value, r: Value, gap: (what: string) => Error): boolean {
  const equal = ((): boolean => {
    if (l === null || r === null) return l === null && r === null;
    const [ln, rn] = [number(l), number(r)];
    if (ln !== undefined && rn !== undefined) return ln === rn;
    if (l.t === 'String' && r.t === 'String') return l.v.toLowerCase() === r.v.toLowerCase();
    if (l.t === 'Boolean' && r.t === 'Boolean') return l.v === r.v;
    throw gap(`a ${l.t} and a ${r.t}`);
  })();
  return equal === (operator === 'EqualTo');
}

/**
 * Whether a reference names the collection a Get Records of many records stored automatically. One that found nothing is null to IsNull, though it reads as an
 * empty collection everywhere else; an empty collection in a variable is not null (case dml/365).
 */
function isFoundCollection(b: Build, reference: string): boolean {
  const lower = reference.toLowerCase();
  const el = [...b.def.elements.values()].find((e) => e.name.toLowerCase() === lower);
  return el?.kind === 'recordLookups' && !childText(el.node, 'outputReference') && childText(el.node, 'getFirstRecordOnly') !== 'true';
}

/**
 * One condition. Built: IsNull, IsBlank on a text or a checkbox, EqualTo and NotEqualTo (a text compares without regard to case, case dml/171), the four orderings of numbers,
 * IsChanged on a field of `$Record` (case triggers/049).
 * Any other operator with a null, and a type not built, raise their gap when the condition is tested.
 */
function compileCondition(b: Build, element: string, node: XmlNode): Test {
  const left = compileRead(b, element, childText(node, 'leftValueReference') ?? '');
  const right = compileValue(b, element, node.children.find((c) => c.name === 'rightValue'));
  const operator = childText(node, 'operator') ?? '';
  const found = operator === 'IsNull' && isFoundCollection(b, childText(node, 'leftValueReference') ?? '');
  if (operator === 'IsChanged') return compileIsChanged(b, element, childText(node, 'leftValueReference') ?? '', left, right);
  return (fr) => {
    const l = left(fr);
    const r = right(fr);
    if (operator === 'IsNull') return (blank(l) || (found && itemsOf(l).length === 0)) === (r?.t === 'Boolean' ? r.v : true);
    const gap = (what: string) => flowGap(fr, element, `condition ${operator} ${what}`);
    // IsBlank: a null, or a text of nothing but spaces; a false checkbox is not blank (case dml/252). Another type raises its gap.
    if (operator === 'IsBlank') {
      if (r?.t !== 'Boolean') throw gap(`with a ${r?.t ?? 'null'}`);
      if (l !== null && l.t !== 'String' && l.t !== 'Boolean') throw gap(`on a ${l.t}`);
      return (l === null || (l.t === 'String' && l.v.trim() === '')) === r.v;
    }
    if (operator === 'EqualTo' || operator === 'NotEqualTo') return equality(operator, l, r, (types) => gap(`on ${types}`));
    // An ordering with a null is false (case dml/171).
    if ((l === null || r === null) && operator in ORDER) return false;
    if (l === null || r === null) throw gap('with a null');
    const [ln, rn] = [number(l), number(r)];
    const order = ORDER[operator];
    if (order && ln !== undefined && rn !== undefined) return order(ln - rn);
    throw gap(`on a ${l.t} and a ${r.t}`);
  };
}

/**
 * IsChanged on a field of `$Record`: it differs from the same field of `$Record__Prior` by Apex `==`, so a text changed only in case is
 * not changed; on an insert nothing is (case triggers/049). On any other reference, or with a value that is not a boolean, its gap.
 */
function compileIsChanged(b: Build, element: string, reference: string, current: (fr: Frame) => Value, right: (fr: Frame) => Value): Test {
  const field = /^\$Record\.([^.]+)$/i.exec(reference)?.[1];
  if (!field) return (fr) => { throw flowGap(fr, element, `condition IsChanged on ${reference}`); };
  const stored = compileRead(b, element, `$Record__Prior.${field}`);
  return (fr) => {
    const r = right(fr);
    if (r?.t !== 'Boolean') throw flowGap(fr, element, `condition IsChanged with a ${r?.t ?? 'null'}`);
    return (!!fr.prior && !fr.ctx.equals(current(fr), stored(fr))) === r.v;
  };
}

/** The conditions of a rule, joined by its `conditionLogic`: `and` or `or`. A custom logic (`1 AND (2 OR 3)`) raises its gap when tested. */
export function compileConditions(b: Build, element: string, rule: XmlNode): Test {
  const tests = childrenNamed(rule, 'conditions').map((c) => compileCondition(b, element, c));
  const logic = childText(rule, 'conditionLogic') ?? 'and';
  if (logic === 'and') return (fr) => tests.every((t) => t(fr));
  if (logic === 'or') return (fr) => tests.some((t) => t(fr));
  return (fr) => { throw flowGap(fr, element, `condition logic ${logic}`); };
}
