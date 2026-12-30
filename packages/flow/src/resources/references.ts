// Flow runner: resources, reading and writing what a flow names: its variables, `$Record` and `$Record__Prior` fields, and the literal values of a `value` node.

import { childText, childrenNamed, type XmlNode } from '@napex/schema';
import { Decimal, boolean, decimal, findField, findRelationship, getField, ref, sobjectOf, string, type ApexObject, type FieldDescribe, type SObjectState, type Value } from '@napex/apex-model';
import type { Build, Frame, Read, Write } from '../running/compiled.ts';
import { compileAutomaticRead } from './automatic-output.ts';
import { compileFlowGlobal, compileLabel, compileUserRole } from './flow-global.ts';
import { unhandledFault } from '../running/fault.ts';
import { flowGap } from '../running/gap.ts';
import { compileFormula, compileRelationshipRead, compileTemplate, getRecordsNamed } from './resources.ts';
import { dayOf, writeField } from './field-write.ts';
import { atDeclaredScale, heldByFlow, isTextOnly, sameText, savedField, withoutText } from './number-text.ts';
import { isDate, isNumber } from './variable-types.ts';

function pathOf(name: string): { head: string; field?: string; deep: boolean } {
  const parts = name.split('.');
  return { head: parts[0]!, ...(parts.length > 1 && { field: parts[1]! }), deep: parts.length > 2 };
}

const recordOf = (fr: Frame, head: string): ApexObject | undefined => (head === '$record' ? fr.record : fr.prior);

export function flowFieldValue(s: SObjectState, f: FieldDescribe): Value {
  const key = f.name.toLowerCase();
  if (s.queried && !s.fields.has(key) && !s.queried.has(key)) throw unhandledFault();
  const v = getField(s, f);
  return v === null && f.type === 'boolean' ? boolean(false) : v;
}

function readsSavedField(b: Build, head: string, name: string): boolean {
  const saved = head === '$record' ? b.def.start.triggerType === 'RecordAfterSave' : getRecordsNamed(b, head) !== undefined;
  const writes = (tag: string) => [...b.def.elements.values()].flatMap((el) => childrenNamed(el.node, tag)).some((item) => childText(item, 'assignToReference')?.toLowerCase() === name.toLowerCase());
  return saved && !writes('assignmentItems') && !writes('outputAssignments') && !writes('outputParameters');
}

const fieldNumber = (v: Value, f: FieldDescribe, saved: boolean): Value => (saved && f.type === 'double' ? savedField(v, f.scale) : v);

export function compileRead(b: Build, element: string, name: string): Read {
  const { head, field, deep } = pathOf(name);
  const lower = head.toLowerCase();
  if (lower === '$record' || lower === '$record__prior') {
    if (deep && lower === '$record') return compileRelationshipRead(element, name);
    if (deep) return (fr) => { throw flowGap(fr, element, `a relationship of ${head} (${name})`); };
    if (!field) return (fr) => { const o = recordOf(fr, lower); return o ? ref(o) : null; };
    const saved = readsSavedField(b, lower, name);
    return (fr) => {
      const o = recordOf(fr, lower);
      if (!o) return null;
      const s = sobjectOf(o)!;
      const f = findField(s.describe, field);
      if (!f) throw flowGap(fr, element, `field ${field} of ${head}`);
      return fieldNumber(flowFieldValue(s, f), f, saved);
    };
  }
  if (lower === '$flow') return compileFlowGlobal(element, field);
  if (lower === '$userrole') return compileUserRole(element, field, deep);
  if (lower === '$label') return compileLabel(element, field, deep);
  if (deep) {
    const el = getRecordsNamed(b, lower);
    const one = el && childText(el.node, 'storeOutputAutomatically') === 'true' && childText(el.node, 'getFirstRecordOnly') === 'true';
    const object = one ? childText(el.node, 'object') : undefined;
    const slot = object ? b.slotNamed(lower) : undefined;
    if (!object || slot === undefined) return (fr) => { throw flowGap(fr, element, `a relationship of ${head} (${name})`); };
    const lookup = name.split('.')[1]!.split(':')[0]!;
    const record = (fr: Frame) => {
      const v = fr.slots[slot]!;
      const s = v?.t === 'Ref' ? sobjectOf(v.v) : undefined;
      if (!s) return null;
      const key = findRelationship(s.describe, lookup);
      return key && flowFieldValue(s, key) === null ? null : (v as { v: ApexObject }).v;
    };
    return compileRelationshipRead(element, name, { object, record });
  }
  const formula = !field ? named(b.def.formulas, head) : undefined;
  if (formula) {
    const value = compileFormula(b, element, formula);
    return formula.dataType === 'Number' ? (fr) => atDeclaredScale(value(fr), formula.scale) : value;
  }
  const template = !field ? named(b.def.textTemplates, head) : undefined;
  if (template) return compileTemplate(b, element, template, compileRead);
  const automatic = field ? compileAutomaticRead(b, head, field) : undefined;
  if (automatic) return automatic;
  const slot = b.slotNamed(lower);
  if (slot === undefined) return (fr) => { throw flowGap(fr, element, `reference to ${name}`); };
  if (!field) {
    return (fr) => {
      const v = fr.slots[slot]!;
      if (isTextOnly(v)) throw flowGap(fr, element, `reading ${name}, a number recorded only as the text a condition compares with`);
      return v;
    };
  }
  const saved = readsSavedField(b, lower, name);
  return (fr) => {
    const v = fr.slots[slot]!;
    if (v === null) return null;
    const s = v.t === 'Ref' ? sobjectOf(v.v) : undefined;
    const f = s && findField(s.describe, field);
    if (!s || !f) throw flowGap(fr, element, `field ${field} of ${head}`);
    return fieldNumber(flowFieldValue(s, f), f, saved);
  };
}

function named<T extends { name: string }>(table: ReadonlyMap<string, T>, name: string): T | undefined {
  return table.get(name) ?? [...table.values()].find((x) => x.name.toLowerCase() === name.toLowerCase());
}

function numberConstant(b: Build, lower: string): Value | undefined {
  const node = childrenNamed(b.def.node, 'constants').find((c) => childText(c, 'name')?.toLowerCase() === lower);
  const held = node && childText(node, 'dataType') === 'Number' ? node.children.find((c) => c.name === 'value')?.children[0] : undefined;
  return held?.name === 'numberValue' ? literalNumber(held.text) : undefined;
}

const literalNumber = (text: string): Value => heldByFlow(decimal(Decimal.parse(text)), text);

function asNumber(v: Value): Value {
  if (v === null) return v;
  const whole = (text: string) => decimal(Decimal.parse(text.includes('.') ? text : `${text}.0`));
  if (v.t === 'Integer' || v.t === 'Long') return whole(String(v.v));
  if (v.t === 'Double') return whole(String(v.v));
  return v;
}

export function compileWrite(b: Build, element: string, name: string): Write {
  const { head, field, deep } = pathOf(name);
  const lower = head.toLowerCase();
  if (lower === '$record' && field && !deep) {
    return (fr, v) => {
      if (!fr.recordWritable) throw flowGap(fr, element, `assignment to ${name} in a flow that runs for a delete or a platform event`);
      const s = sobjectOf(fr.record!)!;
      const f = findField(s.describe, field);
      if (!f) throw flowGap(fr, element, `field ${field} of ${head}`);
      writeField(s, f, v);
    };
  }
  const slot = b.slotNamed(lower);
  if (slot !== undefined && !field) {
    const variable = [...b.def.variables.values()].find((x) => x.name.toLowerCase() === lower);
    if (variable && isNumber(variable)) return (fr, v) => { fr.slots[slot] = sameText(v, variable.dataType === 'Number' ? asNumber(v) : v, variable.scale); };
    if (variable && isDate(variable)) return (fr, v) => { fr.slots[slot] = dayOf(withoutText(v)); };
    return (fr, v) => { fr.slots[slot] = withoutText(v); };
  }
  if (slot !== undefined && !deep) {
    return (fr, v) => {
      const held = fr.slots[slot]!;
      const s = held?.t === 'Ref' ? sobjectOf(held.v) : undefined;
      const f = s && findField(s.describe, field!);
      if (!s || !f) throw flowGap(fr, element, `assignment to ${name}`);
      writeField(s, f, v);
    };
  }
  return (fr) => { throw flowGap(fr, element, `assignment to ${name}`); };
}

export function compileValue(b: Build, element: string, node: XmlNode | undefined): Read {
  const lit = node?.children[0];
  if (!lit) return () => null;
  switch (lit.name) {
    case 'stringValue': {
      const v = string(lit.text);
      return () => v;
    }
    case 'booleanValue': {
      const v = boolean(lit.text === 'true');
      return () => v;
    }
    case 'numberValue': {
      const v = literalNumber(lit.text);
      return () => v;
    }
    case 'elementReference':
      return compileRead(b, element, lit.text);
    default:
      return (fr) => { throw flowGap(fr, element, `${lit.name} as a value`); };
  }
}

export function compileComparedValue(b: Build, element: string, node: XmlNode | undefined): Read {
  const lit = node?.children[0];
  const lower = lit?.name === 'elementReference' ? lit.text.toLowerCase() : undefined;
  const constant = lower === undefined ? undefined : numberConstant(b, lower);
  if (constant) return () => constant;
  const slot = [...b.def.variables.values()].some((v) => v.name.toLowerCase() === lower) ? b.slotNamed(lower!) : undefined;
  return slot === undefined ? compileValue(b, element, node) : (fr) => fr.slots[slot]!;
}
