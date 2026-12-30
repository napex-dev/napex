// Flow runner: resources, reading and writing what a flow names: its variables, `$Record` and `$Record__Prior` fields, and the literal values of a `value` node.

import { childText, childrenNamed, type XmlNode } from '@napex/schema';
import { Decimal, boolean, decimal, findField, findRelationship, getField, getParent, newSObject, ref, sobjectOf, string, type ApexObject, type FieldDescribe, type SObjectState, type Value } from '@napex/apex-model';
import type { Build, Frame, Read, Write } from '../running/compiled.ts';
import { compileAutomaticRead } from './automatic-output.ts';
import { compileFlowGlobal, compileLabel, compileUserRole } from './flow-global.ts';
import { unhandledFault } from '../running/fault.ts';
import { flowGap } from '../running/gap.ts';
import { compileFormula, compileRelationshipRead, compileTemplate, getRecordsNamed, named } from './resources.ts';
import { withCopy } from './collections.ts';
import { UNSET_CHECKBOX } from './converted-text.ts';
import { dayOf, writeField, writeSavedField } from './field-write.ts';
import { doubleForm, heldForm } from './number-scale.ts';
import { atDeclaredScale, heldByFlow, sameText, savedField, withoutText } from './number-text.ts';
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
  return v === null && f.type === 'boolean' ? UNSET_CHECKBOX : v;
}

function readsSavedField(b: Build, head: string, name: string): boolean {
  const saved = head === '$record' ? b.def.start.triggerType === 'RecordAfterSave' : getRecordsNamed(b, head) !== undefined;
  const writes = (tag: string) => [...b.def.elements.values()].flatMap((el) => childrenNamed(el.node, tag)).some((item) => childText(item, 'assignToReference')?.toLowerCase() === name.toLowerCase());
  return saved && !writes('assignmentItems') && !writes('outputAssignments') && !writes('outputParameters');
}

const fieldNumber = (v: Value, f: FieldDescribe, saved: boolean): Value => (saved && f.type === 'double' ? savedField(v, f.scale) : v);

function compileParentRead(b: Build, element: string, name: string): Read {
  const [head = '', lookup = '', field = '', ...further] = name.split('.');
  const slot = b.slotNamed(head.toLowerCase())!;
  return (fr) => {
    const child = sobjectIn(fr.slots[slot]!);
    const key = child && findRelationship(child.describe, lookup);
    const parent = child && key && sobjectIn(getParent(child, key));
    const f = parent && findField(parent.describe, field);
    if (!f || parent.queried || further.length) throw flowGap(fr, element, `a relationship of ${head} (${name})`);
    const v = getField(parent, f);
    if (v === null && f.type === 'boolean') throw flowGap(fr, element, `an empty checkbox of a parent record (${name})`);
    return v;
  };
}

const sobjectIn = (v: Value): SObjectState | undefined => (v?.t === 'Ref' ? sobjectOf(v.v) : undefined);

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
  if (deep && recordVariable(b, head)) return compileParentRead(b, element, name);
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
  if (!field) return (fr) => fr.slots[slot]!;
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

const NONE: ReadonlySet<string> = new Set();

export function recordVariable(b: Build, name: string): string | undefined {
  const variable = named(b.def.variables, name);
  return variable?.isCollection ? undefined : variable?.objectType;
}

function numberConstant(b: Build, lower: string): Value | undefined {
  const node = childrenNamed(b.def.node, 'constants').find((c) => childText(c, 'name')?.toLowerCase() === lower);
  const held = node && childText(node, 'dataType') === 'Number' ? node.children.find((c) => c.name === 'value')?.children[0] : undefined;
  return held?.name === 'numberValue' ? literalNumber(held.text) : undefined;
}

const literalNumber = (text: string): Value => heldByFlow(decimal(doubleForm(Decimal.parse(text))), text);

export function compileWrite(b: Build, element: string, name: string, startsRecord: ReadonlySet<string> = NONE): Write {
  const { head, field, deep } = pathOf(name);
  const lower = head.toLowerCase();
  if (lower === '$record' && field && !deep) {
    return (fr, v, origin) => {
      if (!fr.recordWritable) throw flowGap(fr, element, `assignment to ${name} in a flow that runs for a delete or a platform event`);
      const s = sobjectOf(fr.record!)!;
      const f = findField(s.describe, field);
      if (!f) throw flowGap(fr, element, `field ${field} of ${head}`);
      writeSavedField({ frame: fr, element, origin }, s, f, v);
    };
  }
  const slot = b.slotNamed(lower);
  if (slot !== undefined && !field) {
    const variable = named(b.def.variables, head);
    if (variable && isNumber(variable)) return (fr, v) => { fr.slots[slot] = sameText(v, heldForm(v), variable.scale); };
    if (variable && isDate(variable)) return (fr, v) => { fr.slots[slot] = dayOf(withoutText(v)); };
    return (fr, v) => { fr.slots[slot] = withoutText(v); };
  }
  if (slot !== undefined && !deep) {
    const object = recordVariable(b, head);
    return (fr, v, origin) => {
      const at = { frame: fr, element, origin };
      const held = fr.slots[slot]!;
      const s = held?.t === 'Ref' ? sobjectOf(held.v) : undefined;
      const describe = s?.describe ?? (held === null && object ? fr.host.sobject(object) : undefined);
      const f = describe && findField(describe, field!);
      if (!f || (!s && !startsRecord.has(f.type))) throw flowGap(fr, element, `assignment to ${name}`);
      if (s && !object) return writeField(at, s, f, v);
      const own = held?.t === 'Ref' ? withCopy(held.v) : newSObject(describe);
      writeField(at, sobjectOf(own)!, f, v);
      fr.slots[slot] = ref(own);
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
  return constant ? () => constant : compileValue(b, element, node);
}
