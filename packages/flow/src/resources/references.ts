// Flow runner: resources, reading and writing what a flow names: its variables, `$Record` and `$Record__Prior` fields, and the literal values of a `value` node.

import { childText, type XmlNode } from '@napex/schema';
import { Decimal, boolean, decimal, findField, findRelationship, getField, newSObject, ref, sobjectOf, string, type ApexObject, type FieldDescribe, type SObjectState, type Value } from '@napex/apex-model';
import type { Build, Frame, Read, Write } from '../running/compiled.ts';
import { compileAutomaticRead } from './automatic-output.ts';
import { compileFlowGlobal, compileLabel, compileUserRole } from './flow-global.ts';
import { unhandledFault } from '../running/fault.ts';
import { flowGap } from '../running/gap.ts';
import { compileFormula, compileRelationshipRead, compileTemplate, getRecordsNamed } from './resources.ts';
import { withCopy } from './collections.ts';
import { dayOf, writeField } from './field-write.ts';
import { isSettled, shortest, storedNumber } from './number-scale.ts';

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

export function compileRead(b: Build, element: string, name: string): Read {
  const { head, field, deep } = pathOf(name);
  const lower = head.toLowerCase();
  if (lower === '$record' || lower === '$record__prior') {
    if (deep && lower === '$record') return compileRelationshipRead(element, name);
    if (deep) return (fr) => { throw flowGap(fr, element, `a relationship of ${head} (${name})`); };
    if (!field) return (fr) => { const o = recordOf(fr, lower); return o ? ref(o) : null; };
    return (fr) => {
      const o = recordOf(fr, lower);
      if (!o) return null;
      const s = sobjectOf(o)!;
      const f = findField(s.describe, field);
      if (!f) throw flowGap(fr, element, `field ${field} of ${head}`);
      return flowFieldValue(s, f);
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
  if (formula) return compileFormula(b, element, formula);
  const template = !field ? named(b.def.textTemplates, head) : undefined;
  if (template) return compileTemplate(b, element, template, compileRead);
  const automatic = field ? compileAutomaticRead(b, head, field) : undefined;
  if (automatic) return automatic;
  const slot = b.slotNamed(lower);
  if (slot === undefined) return (fr) => { throw flowGap(fr, element, `reference to ${name}`); };
  if (!field) return (fr) => fr.slots[slot]!;
  return (fr) => {
    const v = fr.slots[slot]!;
    if (v === null) return null;
    const s = v.t === 'Ref' ? sobjectOf(v.v) : undefined;
    const f = s && findField(s.describe, field);
    if (!s || !f) throw flowGap(fr, element, `field ${field} of ${head}`);
    return flowFieldValue(s, f);
  };
}

function named<T extends { name: string }>(table: ReadonlyMap<string, T>, name: string): T | undefined {
  return table.get(name) ?? [...table.values()].find((x) => x.name.toLowerCase() === name.toLowerCase());
}

const NONE: ReadonlySet<string> = new Set();

export function recordVariable(b: Build, name: string): string | undefined {
  const variable = named(b.def.variables, name);
  return variable?.isCollection ? undefined : variable?.objectType;
}

export function compileWrite(b: Build, element: string, name: string, startsRecord: ReadonlySet<string> = NONE): Write {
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
    const variable = named(b.def.variables, head);
    const type = variable?.isCollection ? undefined : variable?.dataType;
    if (type === 'Number' || type === 'Currency') return (fr, v) => { fr.slots[slot] = storedNumber(v); };
    if (type === 'Date') return (fr, v) => { fr.slots[slot] = dayOf(v); };
    return (fr, v) => { fr.slots[slot] = v?.t === 'Ref' && v.v === fr.record ? ref(withCopy(v.v)) : v; };
  }
  if (slot !== undefined && !deep) {
    const object = recordVariable(b, head);
    return (fr, v) => {
      const held = fr.slots[slot]!;
      const s = held?.t === 'Ref' ? sobjectOf(held.v) : undefined;
      const describe = s?.describe ?? (held === null && object ? fr.host.sobject(object) : undefined);
      const f = describe && findField(describe, field!);
      if (!f || (!s && !startsRecord.has(f.type))) throw flowGap(fr, element, `assignment to ${name}`);
      if (s && !object) return writeField(s, f, v);
      const own = held?.t === 'Ref' ? withCopy(held.v) : newSObject(describe);
      writeField(sobjectOf(own)!, f, v);
      fr.slots[slot] = ref(own);
    };
  }
  return (fr) => { throw flowGap(fr, element, `assignment to ${name}`); };
}

export function compileOperand(b: Build, element: string, node: XmlNode | undefined): Read {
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
      const v = decimal(Decimal.parse(lit.text));
      return () => v;
    }
    case 'elementReference':
      return compileRead(b, element, lit.text);
    default:
      return (fr) => { throw flowGap(fr, element, `${lit.name} as a value`); };
  }
}

export function compileValue(b: Build, element: string, node: XmlNode | undefined): Read {
  const lit = node?.children[0];
  if (lit?.name !== 'numberValue') return compileOperand(b, element, node);
  const written = Decimal.parse(lit.text);
  const v = decimal(shortest(written));
  return isSettled(written) ? () => v : (fr) => { throw flowGap(fr, element, `the number ${lit.text} as a value`); };
}
