// Flow runner: resources, reading and writing what a flow names: its variables, `$Record` and `$Record__Prior` fields, and the literal values of a `value` node.

import { childText, childrenNamed, type XmlNode } from '@napex/schema';
import { ApexException, Decimal, boolean, dateValue, datetimeValue, decimal, fieldApexType, findField, findRelationship, getField, getParent, newSObject, ref, sobjectOf, string, type ApexObject, type FieldDescribe, type SObjectState, type Value } from '@napex/apex-model';
import { parseIsoDate, parseIsoDatetime } from '@napex/apex-values';
import type { Build, Frame, Read, Write } from '../running/compiled.ts';
import { automaticOutput, compileAutomaticRead, compileTemplateOutput } from './automatic-output.ts';
import { compileCreatedId } from './created-id.ts';
import { compileFlowGlobal, compileLabel, compileUser, compileUserRole } from './flow-global.ts';
import { unhandledFault } from '../running/fault.ts';
import { flowGap } from '../running/gap.ts';
import { compileFormula, compilePriorRelationshipRead, compileRelationshipRead, compileTemplate, elementNamed, getRecordsNamed, isNumberFormula, named } from './resources.ts';
import { copyToCollect, withCopy } from './collections.ts';
import { UNSET_CHECKBOX, UNSET_PARENT_CHECKBOX, formulaInTemplate, heldByVariable } from './converted-text.ts';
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

const FAILS_BARE = new Set(['assignments', 'decisions', 'subflows']);

const fieldNumber = (v: Value, f: FieldDescribe, saved: boolean): Value => (saved && f.type === 'double' ? savedField(v, f.scale) : v);

function compileParentRead(b: Build, element: string, name: string): Read {
  const [head = '', lookup = '', field = '', ...further] = name.split('.');
  const slot = b.slotNamed(head.toLowerCase())!;
  const held = { object: recordVariable(b, head)!, record: (fr: Frame) => (fr.slots[slot] as { v: ApexObject }).v };
  const readById = compileRelationshipRead(element, name, held);
  const readId = compileRelationshipRead(element, `${head}.${lookup}.Id`, held);
  const failsBare = [...b.def.elements.values()].some((el) => el.name === element && FAILS_BARE.has(el.kind));
  return (fr) => {
    const gap = () => flowGap(fr, element, `a relationship of ${head} (${name})`);
    if (further.length) throw gap();
    const child = sobjectIn(fr.slots[slot]!);
    if (!child) return null;
    const key = findRelationship(child.describe, lookup);
    if (!key) throw gap();
    const parent = sobjectIn(getParent(child, key));
    if (parent) {
      const f = findField(parent.describe, field);
      if (!f || (parent.queried && !(isTextField(f) && isKnown(parent, f.name)))) throw gap();
      const v = getField(parent, f);
      return v === null && f.type === 'boolean' ? UNSET_PARENT_CHECKBOX : v;
    }
    const wasQueried = child.queried?.has(lookup.toLowerCase());
    if (!wasQueried && !isKnown(child, key.name)) throw gap();
    if (wasQueried || getField(child, key) === null) {
      if (getField(child, findField(child.describe, 'Id')!) === null) return null;
      const emptyLookup = (detail: string) => flowGap(fr, element, `an empty lookup of a saved record (${name}) ${detail}`);
      if (wasQueried || child.fields.has(key.name.toLowerCase()) || child.queried?.has(key.name.toLowerCase())) throw emptyLookup('that was queried or set to null');
      if (fr.record) throw emptyLookup('in a flow that runs for a record');
      if (!failsBare) throw emptyLookup('in an element that words the fault itself');
      throw new ApexException('System.FlowException', `The flow failed to access the value for ${name} because it hasn't been set or assigned.`);
    }
    const [target, ...others] = key.referenceTo ?? [];
    const describe = target && !others.length ? fr.host.sobject(target) : undefined;
    const f = describe && findField(describe, field);
    if (!f || !isTextField(f)) throw gap();
    const found = readById(fr);
    if (found === null && readId(fr) === null) throw flowGap(fr, element, `a lookup that names no record (${name})`);
    return found;
  };
}

const isTextField = (f: FieldDescribe): boolean => fieldApexType(f) === 'String';

const isKnown = (s: SObjectState, field: string): boolean => !s.queried || s.fields.has(field.toLowerCase()) || s.queried.has(field.toLowerCase());

const sobjectIn = (v: Value): SObjectState | undefined => (v?.t === 'Ref' ? sobjectOf(v.v) : undefined);

export function compileRead(b: Build, element: string, name: string): Read {
  const { head, field, deep } = pathOf(name);
  const lower = head.toLowerCase();
  if (lower === '$record' || lower === '$record__prior') {
    if (deep && lower === '$record') return compileRelationshipRead(element, name);
    if (deep) return compilePriorRelationshipRead(b, element, name);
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
  if (lower === '$flow') return compileFlowGlobal(b, element, field);
  if (lower === '$user') return compileUser(b, element, name, field, deep);
  if (lower === '$userrole') return compileUserRole(b, element, field, deep);
  if (lower === '$label') return compileLabel(b, element, field, deep);
  const automatic = automaticOutput(b, name);
  if (automatic) {
    const [, output, inner, further] = name.split('.');
    const read = compileAutomaticRead(b, automatic);
    if (inner === undefined) return read;
    if (further !== undefined) return b.gap(element, `a relationship of ${head} (${name})`);
    const record = automatic.element.kind === 'actionCalls' ? failingUnqueried(b, element, name, inner, read) : read;
    const value = compileFieldRead(element, `${head}.${output}`, inner, record, false);
    return (fr) => {
      const v = value(fr);
      if (v === UNSET_CHECKBOX) throw flowGap(fr, element, `an empty checkbox of a record stored under an element's name (${name})`);
      return v;
    };
  }
  if (deep && recordVariable(b, head)) {
    const read = compileParentRead(b, element, name);
    return (fr) => {
      const v = read(fr);
      if (v === UNSET_PARENT_CHECKBOX) throw flowGap(fr, element, `an empty checkbox of a parent record (${name})`);
      return v;
    };
  }
  if (deep) {
    const el = getRecordsNamed(b, lower);
    const one = el && childText(el.node, 'storeOutputAutomatically') === 'true' && childText(el.node, 'getFirstRecordOnly') === 'true';
    const object = one ? childText(el.node, 'object') : undefined;
    const slot = object ? b.slotNamed(lower) : undefined;
    if (!object || slot === undefined) return b.gap(element, `a relationship of ${head} (${name})`);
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
  if (template) return compileTemplate(b, element, template, compileTemplateRead);
  const createdId = !field ? compileCreatedId(b, element, head) : undefined;
  if (createdId) return createdId;
  const slot = b.slotNamed(lower);
  if (slot === undefined) return b.gap(element, `reference to ${name}`);
  if (!field) return (fr) => fr.slots[slot]!;
  return compileFieldRead(element, head, field, (fr) => fr.slots[slot]!, readsSavedField(b, lower, name));
}

function failingUnqueried(b: Build, element: string, name: string, field: string, record: Read): Read {
  const failsBare = [...b.def.elements.values()].some((el) => el.name === element && FAILS_BARE.has(el.kind));
  return (fr) => {
    const v = record(fr);
    const s = sobjectIn(v);
    if (!s?.queried || !findField(s.describe, field) || isKnown(s, field)) return v;
    if (fr.record || !failsBare) throw flowGap(fr, element, `a field that was not queried (${name}) ${fr.record ? 'in a flow that runs for a record' : 'in an element that words the fault itself'}`);
    throw new ApexException('System.FlowException', `The flow failed to access the value for ${name} because it hasn't been set or assigned.`);
  };
}

function compileFieldRead(element: string, head: string, field: string, record: Read, saved: boolean): Read {
  return (fr) => {
    const v = record(fr);
    if (v === null) return null;
    const s = v.t === 'Ref' ? sobjectOf(v.v) : undefined;
    const f = s && findField(s.describe, field);
    if (!s || !f) throw flowGap(fr, element, `field ${field} of ${head}`);
    return fieldNumber(flowFieldValue(s, f), f, saved);
  };
}

export function compileTemplateRead(b: Build, element: string, name: string): Read {
  const read = compileRead(b, element, name);
  const stored = automaticOutput(b, name);
  if (stored) return compileTemplateOutput(element, stored, read, name.split('.').length > 2);
  const formula = named(b.def.formulas, name);
  if (!formula || !isNumberFormula(formula)) return read;
  return (fr) => formulaInTemplate({ frame: fr, element }, formula, read(fr));
}

const NONE: ReadonlySet<string> = new Set();

const RECORD_WRITING: ReadonlySet<string> = new Set(['RecordBeforeSave', 'RecordAfterSave', 'RecordBeforeDelete']);

function foundRecordObject(b: Build, name: string): string | undefined {
  const el = elementNamed(b, name);
  const one = el?.kind === 'recordLookups' && childText(el.node, 'storeOutputAutomatically') === 'true' && childText(el.node, 'getFirstRecordOnly') === 'true';
  return one ? childText(el.node, 'object') : undefined;
}

export function recordVariable(b: Build, name: string): string | undefined {
  const variable = named(b.def.variables, name);
  return variable?.isCollection ? undefined : variable?.objectType;
}

function constantLiteral(b: Build, lower: string, dataType: string): XmlNode | undefined {
  const node = childrenNamed(b.def.node, 'constants').find((c) => childText(c, 'name')?.toLowerCase() === lower);
  return node && childText(node, 'dataType') === dataType ? node.children.find((c) => c.name === 'value')?.children[0] : undefined;
}

function textConstant(b: Build, node: XmlNode | undefined): string | undefined {
  const lit = node?.children[0];
  const held = lit?.name === 'elementReference' ? constantLiteral(b, lit.text.toLowerCase(), 'String') : undefined;
  return held?.name === 'stringValue' ? held.text : undefined;
}

export const isEmptyConstant = (b: Build, node: XmlNode | undefined): boolean => textConstant(b, node) === '';

export function compileTextConstant(b: Build, node: XmlNode | undefined): Read | undefined {
  const text = textConstant(b, node);
  if (text === undefined) return undefined;
  const v = text === '' ? null : string(text);
  return () => v;
}

export function compileActionInput(b: Build, element: string, node: XmlNode | undefined): Read {
  const text = textConstant(b, node);
  if (text === undefined) return compileValue(b, element, node);
  const v = string(text);
  return () => v;
}

function numberConstant(b: Build, lower: string): Value | undefined {
  const held = constantLiteral(b, lower, 'Number');
  return held?.name === 'numberValue' ? literalNumber(held.text) : undefined;
}

const literalNumber = (text: string): Value => heldByFlow(decimal(doubleForm(Decimal.parse(text))), text);

export function compileWrite(b: Build, element: string, name: string, startsRecord: ReadonlySet<string> = NONE): Write {
  const { head, field, deep } = pathOf(name);
  const lower = head.toLowerCase();
  if (lower === '$record' && field && !deep) {
    if (!RECORD_WRITING.has(b.def.start.triggerType ?? '')) return b.gap(element, `assignment to ${name} in a flow that runs for a delete or a platform event`);
    return (fr, v, origin) => {
      if (!fr.record) throw flowGap(fr, element, `assignment to ${name} in a flow without a triggering record`);
      const s = sobjectOf(fr.record)!;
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
    return (fr, v, origin) => { fr.slots[slot] = withoutText(variable ? heldByVariable({ frame: fr, element, origin }, variable, v) : v); };
  }
  if (slot !== undefined && !deep) {
    const object = recordVariable(b, head);
    const found = foundRecordObject(b, head);
    const loopItem = elementNamed(b, head)?.kind === 'loops';
    return (fr, v, origin) => {
      const at = { frame: fr, element, origin };
      const held = fr.slots[slot]!;
      const s = held?.t === 'Ref' ? sobjectOf(held.v) : undefined;
      const started = held === null ? (object ?? found) : undefined;
      const describe = s?.describe ?? (started ? fr.host.sobject(started) : undefined);
      const f = describe && findField(describe, field!);
      if (!f || (!s && !startsRecord.has(f.type))) throw flowGap(fr, element, `assignment to ${name}`);
      if (s && !object && !loopItem) return writeField(at, s, f, v);
      const own = held?.t !== 'Ref' ? ref(newSObject(describe)) : loopItem ? copyToCollect(held) : ref(withCopy(held.v));
      const emptyConstant = started && f.type === 'reference' && v === null && origin?.from === 'constant';
      writeField(at, sobjectOf((own as { v: ApexObject }).v)!, f, emptyConstant ? string('') : v);
      fr.slots[slot] = own;
    };
  }
  return b.gap(element, `assignment to ${name}`);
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
      return b.gap(element, `${lit.name} as a value`);
  }
}

export function compileWrittenValue(b: Build, element: string, node: XmlNode | undefined): Read {
  const lit = node?.children[0];
  if (lit?.name === 'elementReference' && pathOf(lit.text).deep && recordVariable(b, pathOf(lit.text).head)) return compileParentRead(b, element, lit.text);
  const days = lit?.name === 'dateValue' ? parseIsoDate(lit.text) : undefined;
  const ms = lit?.name === 'dateTimeValue' ? parseIsoDatetime(lit.text) : undefined;
  if (days === undefined && ms === undefined) return compileValue(b, element, node);
  const v = days === undefined ? datetimeValue(ms!) : dateValue(days);
  return () => v;
}

export function compileComparedValue(b: Build, element: string, node: XmlNode | undefined): Read {
  const lit = node?.children[0];
  const lower = lit?.name === 'elementReference' ? lit.text.toLowerCase() : undefined;
  const constant = lower === undefined ? undefined : numberConstant(b, lower);
  return constant ? () => constant : compileValue(b, element, node);
}
