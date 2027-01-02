// Flow runner: resources, reading and writing what a flow names: its variables, `$Record` and `$Record__Prior` fields, and the literal values of a `value` node.

import { childText, childrenNamed, type FlowFormula, type FlowVariable, type XmlNode } from '@napex/schema';
import { feature, safeToShow, referenceName, ApexException, boolean, dateValue, datetimeValue, fieldApexType, findField, findRelationship, getField, getParent, newSObject, ref, sobjectOf, string, type ApexObject, type FieldDescribe, type SObjectState, type Value } from '@napex/apex-model';
import { parseIsoDate, parseIsoDatetime } from '@napex/apex-values';
import type { Build, Frame, Read, Write } from '../running/compiled.ts';
import { automaticOutput, compileAutomaticRead, compileTemplateOutput } from './automatic-output.ts';
import { compileCreatedId } from './created-id.ts';
import { compileFlowGlobal, compileLabel, compileUser, compileUserRole } from './flow-global.ts';
import { unhandledFault } from '../running/fault.ts';
import { flowGap } from '../running/gap.ts';
import { compileFormula, compilePriorRelationshipRead, compileRelationshipRead, compileTemplate, isNumberFormula } from './resources.ts';
import { copyToCollect, withCopy } from './collections.ts';
import { UNSET_CHECKBOX, UNSET_PARENT_CHECKBOX, formulaInTemplate, heldByVariable } from './converted-text.ts';
import { dayOf, writeField, writeSavedField } from './field-write.ts';
import { heldForm } from './number-scale.ts';
import { atDeclaredScale, sameText, savedField, withoutText, literalNumber } from './number-text.ts';
import { isDate, isNumber } from './variable-types.ts';
import { findsFirstRecord, resolveReference, resourceNamed, withPath, type FlowReference, type FlowResource, type Written } from './flow-reference.ts';
import { slotHolding } from './resource-slot.ts';

const recordOf = (fr: Frame, head: string): ApexObject | undefined => (head === '$record' ? fr.record : fr.prior);

export function flowFieldValue(s: SObjectState, f: FieldDescribe): Value {
  const key = f.name.toLowerCase();
  if (s.queried && !s.fields.has(key) && !s.queried.has(key)) throw unhandledFault();
  const v = getField(s, f);
  return v === null && f.type === 'boolean' ? UNSET_CHECKBOX : v;
}

function readsSavedField(b: Build, reference: FlowReference): boolean {
  const saved = reference.kind === 'global' ? reference.global === '$record' && b.def.start.triggerType === 'RecordAfterSave' : reference.kind === 'found records';
  const writes = (tag: string) => [...b.def.elements.values()].flatMap((el) => childrenNamed(el.node, tag)).some((item) => childText(item, 'assignToReference')?.toLowerCase() === reference.written.toLowerCase());
  return saved && !writes('assignmentItems') && !writes('outputAssignments') && !writes('outputParameters');
}

const FAILS_BARE = new Set(['assignments', 'decisions', 'subflows']);

const fieldNumber = (v: Value, f: FieldDescribe, saved: boolean): Value => (saved && f.type === 'double' ? savedField(v, f.scale) : v);

function compileParentRead(b: Build, element: string, reference: Written, variable: FlowVariable): Read {
  const { written: name, head, path: [lookup = '', field = '', ...further] } = reference;
  const slot = b.slotOf(variable.name);
  const held = { object: variable.objectType!, record: (fr: Frame) => (fr.slots[slot] as { v: ApexObject }).v };
  const readById = compileRelationshipRead(element, reference, held);
  const readId = compileRelationshipRead(element, withPath(reference, lookup, 'Id'), held);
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

function compileRecordRead(b: Build, element: string, reference: FlowReference & { kind: 'global' }): Read {
  const { head, global, path: [field, ...deeper] } = reference;
  if (deeper.length) return global === '$record' ? compileRelationshipRead(element, reference) : compilePriorRelationshipRead(b, element, reference);
  if (!field) return (fr) => { const o = recordOf(fr, global); return o ? ref(o) : null; };
  const saved = readsSavedField(b, reference);
  return (fr) => {
    const o = recordOf(fr, global);
    if (!o) return null;
    const s = sobjectOf(o)!;
    const f = findField(s.describe, field);
    if (!f) throw flowGap(fr, element, `field ${field} of ${head}`);
    return fieldNumber(flowFieldValue(s, f), f, saved);
  };
}

function compileGlobalRead(b: Build, element: string, reference: FlowReference & { kind: 'global' }): Read {
  const { written: name, path: [field, ...deeper] } = reference;
  const deep = deeper.length > 0;
  switch (reference.global) {
    case '$record':
    case '$record__prior':
      return compileRecordRead(b, element, reference);
    case '$flow':
      return compileFlowGlobal(b, element, field);
    case '$user':
      return compileUser(b, element, name, field, deep);
    case '$userrole':
      return compileUserRole(b, element, field, deep);
    case '$label':
      return compileLabel(b, element, field, deep);
    default:
      return unreadable(b, element, reference);
  }
}

const unreadable = (b: Build, element: string, { written, head, path }: Written): Read =>
  b.gap(element, path.length > 1 ? feature`a relationship of ${head} (${written})` : feature`reference to ${referenceName(written)}`);

function compileStoredRead(b: Build, element: string, { written: name, head, path }: Written): Read {
  const stored = automaticOutput(b, name);
  if (!stored) return b.gap(element, feature`reading ${name}, all the outputs an element stored as one value`);
  const [output, inner, further] = path;
  const read = compileAutomaticRead(b, stored);
  if (inner === undefined) return read;
  if (further !== undefined) return b.gap(element, feature`a relationship of ${head} (${name})`);
  const record = stored.element.kind === 'actionCalls' ? failingUnqueried(b, element, name, inner, read) : read;
  const value = compileFieldRead(element, `${head}.${output}`, inner, record, false);
  return (fr) => {
    const v = value(fr);
    if (v === UNSET_CHECKBOX) throw flowGap(fr, element, `an empty checkbox of a record stored under an element's name (${name})`);
    return v;
  };
}

function compileVariableParentRead(b: Build, element: string, reference: Written, variable: FlowVariable): Read {
  const read = compileParentRead(b, element, reference, variable);
  return (fr) => {
    const v = read(fr);
    if (v === UNSET_PARENT_CHECKBOX) throw flowGap(fr, element, `an empty checkbox of a parent record (${reference.written})`);
    return v;
  };
}

function compileFoundParentRead(b: Build, element: string, reference: FlowReference, object: string): Read {
  const slot = slotHolding(b, reference)!;
  const lookup = reference.path[0]!.split(':')[0]!;
  const record = (fr: Frame) => {
    const v = fr.slots[slot]!;
    const s = sobjectIn(v);
    if (!s) return null;
    const key = findRelationship(s.describe, lookup);
    return key && flowFieldValue(s, key) === null ? null : (v as { v: ApexObject }).v;
  };
  return compileRelationshipRead(element, reference, { object, record });
}

function compileHeldRead(b: Build, element: string, reference: FlowReference): Read {
  const { head, path: [field, ...deeper] } = reference;
  const slot = slotHolding(b, reference);
  if (slot === undefined || deeper.length) return unreadable(b, element, reference);
  const held: Read = (fr) => fr.slots[slot]!;
  return field ? compileFieldRead(element, head, field, held, readsSavedField(b, reference)) : held;
}

function compileFormulaRead(b: Build, element: string, formula: FlowFormula): Read {
  const value = compileFormula(b, element, formula);
  return formula.dataType === 'Number' ? (fr) => atDeclaredScale(value(fr), formula.scale) : value;
}

export function compileRead(b: Build, element: string, name: string): Read {
  const reference = resolveReference(b.def, name);
  const whole = !reference.path.length;
  const ofParent = reference.path.length > 1;
  switch (reference.kind) {
    case 'global':
      return compileGlobalRead(b, element, reference);
    case 'formula':
      return whole ? compileFormulaRead(b, element, reference.formula) : unreadable(b, element, reference);
    case 'template':
      return whole ? compileTemplate(b, element, reference.template, compileTemplateRead) : unreadable(b, element, reference);
    case 'created id':
      return whole ? compileCreatedId(b, element, reference.element) : unreadable(b, element, reference);
    case 'stored outputs':
      return compileStoredRead(b, element, reference);
    case 'variable':
      return ofParent && objectHeld(reference) ? compileVariableParentRead(b, element, reference, reference.variable) : compileHeldRead(b, element, reference);
    case 'found records': {
      const object = foundObject(reference);
      return ofParent && object ? compileFoundParentRead(b, element, reference, object) : compileHeldRead(b, element, reference);
    }
    case 'loop item':
    case 'outcome':
      return compileHeldRead(b, element, reference);
    case 'success':
      return b.gap(element, feature`reading ${name}, whether an element did anything`);
    case 'nothing stored':
      return b.gap(element, feature`reading ${name}, an element that stores nothing`);
    case 'unbuilt output':
      return b.gap(element, feature`reading ${name}, the output of an element that is not built (${safeToShow(reference.element.kind)})`);
    case 'constant':
    case 'unknown':
      return unreadable(b, element, reference);
  }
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
  const resource = resourceNamed(b.def, name);
  if (resource?.kind === 'nothing stored') return () => null;
  const read = compileRead(b, element, name);
  const stored = automaticOutput(b, name);
  if (stored) return compileTemplateOutput(element, stored, read, resolveReference(b.def, name).path.length > 1);
  if (resource?.kind !== 'formula' || !isNumberFormula(resource.formula)) return read;
  const { formula } = resource;
  return (fr) => formulaInTemplate({ frame: fr, element }, formula, read(fr));
}

const NONE: ReadonlySet<string> = new Set();

const RECORD_WRITING: ReadonlySet<string> = new Set(['RecordBeforeSave', 'RecordAfterSave', 'RecordBeforeDelete']);

const foundObject = (resource: FlowResource): string | undefined => (resource.kind === 'found records' && findsFirstRecord(resource.element) ? childText(resource.element.node, 'object') : undefined);

export const objectHeld = (resource: FlowResource): string | undefined => (resource.kind === 'variable' && !resource.variable.isCollection ? resource.variable.objectType : undefined);

export function compileWrite(b: Build, element: string, name: string, startsRecord: ReadonlySet<string> = NONE): Write {
  const reference = resolveReference(b.def, name);
  const { head, path: [field, ...deeper] } = reference;
  if (reference.kind === 'global' && reference.global === '$record' && field && !deeper.length) {
    if (!RECORD_WRITING.has(b.def.start.triggerType ?? '')) return b.gap(element, feature`assignment to ${referenceName(name)} in a flow that runs for a delete or a platform event`);
    return (fr, v, origin) => {
      if (!fr.record) throw flowGap(fr, element, `assignment to ${name} in a flow without a triggering record`);
      const s = sobjectOf(fr.record)!;
      const f = findField(s.describe, field);
      if (!f) throw flowGap(fr, element, `field ${field} of ${head}`);
      writeSavedField({ frame: fr, element, origin }, s, f, v);
    };
  }
  const slot = slotHolding(b, reference);
  if (slot !== undefined && !field) {
    const variable = reference.kind === 'variable' ? reference.variable : undefined;
    if (variable && isNumber(variable)) return (fr, v) => { fr.slots[slot] = sameText(v, heldForm(v), variable.scale); };
    if (variable && isDate(variable)) return (fr, v) => { fr.slots[slot] = dayOf(withoutText(v)); };
    return (fr, v, origin) => { fr.slots[slot] = withoutText(variable ? heldByVariable({ frame: fr, element, origin }, variable, v) : v); };
  }
  if (slot !== undefined && !deeper.length) {
    const object = objectHeld(reference);
    const found = foundObject(reference);
    const loopItem = reference.kind === 'loop item';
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
  return b.gap(element, feature`assignment to ${referenceName(name)}`);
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
      return b.gap(element, feature`${safeToShow(lit.name)} as a value`);
  }
}

export function compileWrittenValue(b: Build, element: string, node: XmlNode | undefined): Read {
  const lit = node?.children[0];
  const reference = lit?.name === 'elementReference' ? resolveReference(b.def, lit.text) : undefined;
  if (reference?.kind === 'variable' && reference.path.length > 1 && objectHeld(reference)) return compileParentRead(b, element, reference, reference.variable);
  const days = lit?.name === 'dateValue' ? parseIsoDate(lit.text) : undefined;
  const ms = lit?.name === 'dateTimeValue' ? parseIsoDatetime(lit.text) : undefined;
  if (days === undefined && ms === undefined) return compileValue(b, element, node);
  const v = days === undefined ? datetimeValue(ms!) : dateValue(days);
  return () => v;
}
