// Flow runner: resources, reading and writing what a flow names: its variables, `$Record` and `$Record__Prior` fields, and the literal values of a `value` node.

import type { XmlNode } from '@napex/mirror';
import { Decimal, boolean, decimal, fieldValue, findField, getField, ref, setField, sobjectOf, string, type ApexObject, type FieldDescribe, type SObjectState, type Value } from '@napex/plugin-api';
import type { Build } from './compile.ts';
import { compileAutomaticRead } from './automatic-output.ts';
import type { Frame } from './compiled.ts';
import { compileFlowGlobal, compileLabel, compileUserRole } from './flow-global.ts';
import { unhandledFault } from './fault.ts';
import { flowGap } from './gap.ts';
import { compileFormula, compileRelationshipRead, compileTemplate } from './resources.ts';

export type Read = (fr: Frame) => Value;
export type Write = (fr: Frame, v: Value) => void;

/** Splits `$Record.Field__c` into the resource and the field. A path longer than one field (a relationship) has `deep` set. */
function pathOf(name: string): { head: string; field?: string; deep: boolean } {
  const parts = name.split('.');
  return { head: parts[0]!, ...(parts.length > 1 && { field: parts[1]! }), deep: parts.length > 2 };
}

const recordOf = (fr: Frame, head: string): ApexObject | undefined => (head === '$record' ? fr.record : fr.prior);

/** A field of a record as a flow reads it: a checkbox is never null, an unset one reads false (case triggers/049). */
export function flowFieldValue(s: SObjectState, f: FieldDescribe): Value {
  // On a record a Get Records stored, a field it did not select faults the interview (case dml/240).
  const key = f.name.toLowerCase();
  if (s.queried && !s.fields.has(key) && !s.queried.has(key)) throw unhandledFault();
  const v = getField(s, f);
  return v === null && f.type === 'boolean' ? boolean(false) : v;
}

/** A reader for a name: a variable's slot, `$Record`, `$Record__Prior` or a field of either. Any other resource raises its gap when read. */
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
  if (deep) return (fr) => { throw flowGap(fr, element, `a relationship of ${head} (${name})`); };
  const formula = !field ? named(b.def.formulas, head) : undefined;
  if (formula) return compileFormula(b, element, formula);
  const template = !field ? named(b.def.textTemplates, head) : undefined;
  if (template) return compileTemplate(b, element, template, compileRead);
  const automatic = field ? compileAutomaticRead(b, head, field) : undefined;
  if (automatic) return automatic;
  const slot = slotNamed(b, lower);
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

/** The entry of a flow's table of formulas or templates under a name: names are not case-sensitive. */
function named<T extends { name: string }>(table: ReadonlyMap<string, T>, name: string): T | undefined {
  return table.get(name) ?? [...table.values()].find((x) => x.name.toLowerCase() === name.toLowerCase());
}

/** The slot of a variable, or of the automatic output of an element (Get Records, Create Records, a loop's item); undefined for a name the flow does not make. */
export function slotNamed(b: Build, lower: string): number | undefined {
  const slot = b.existingSlot(lower);
  if (slot !== undefined) return slot;
  return [...b.def.elements.values()].some((e) => e.name.toLowerCase() === lower) ? b.slotOf(lower) : undefined;
}

/** A Number variable holds a Decimal, whatever Apex number is assigned to it (an invocable's Integer output reads back as 3.0, case core/037). */
function asNumber(v: Value): Value {
  if (v === null) return v;
  // The org reads a whole Number back with one decimal place (3.0, case core/039), as a Decimal made from a Double.
  const whole = (text: string) => decimal(Decimal.parse(text.includes('.') ? text : `${text}.0`));
  if (v.t === 'Integer' || v.t === 'Long') return whole(String(v.v));
  if (v.t === 'Double') return whole(String(v.v));
  return v;
}

/** A writer for a name: a variable's slot or a field of `$Record`. Anything else raises its gap when written. */
export function compileWrite(b: Build, element: string, name: string): Write {
  const { head, field, deep } = pathOf(name);
  const lower = head.toLowerCase();
  if (lower === '$record' && field && !deep) {
    return (fr, v) => {
      if (!fr.recordWritable) throw flowGap(fr, element, `assignment to ${name} in a flow that runs for a delete`);
      const s = sobjectOf(fr.record!)!;
      const f = findField(s.describe, field);
      if (!f) throw flowGap(fr, element, `field ${field} of ${head}`);
      setField(s, f, fieldValue(s.describe, f, v));
    };
  }
  const slot = slotNamed(b, lower);
  if (slot !== undefined && !field) {
    const number = [...b.def.variables.values()].some((x) => x.name.toLowerCase() === lower && x.dataType === 'Number' && !x.isCollection);
    return (fr, v) => { fr.slots[slot] = number ? asNumber(v) : v; };
  }
  if (slot !== undefined && !deep) {
    return (fr, v) => {
      const held = fr.slots[slot]!;
      const s = held?.t === 'Ref' ? sobjectOf(held.v) : undefined;
      const f = s && findField(s.describe, field!);
      if (!s || !f) throw flowGap(fr, element, `assignment to ${name}`);
      setField(s, f, fieldValue(s.describe, f, v));
    };
  }
  return (fr) => { throw flowGap(fr, element, `assignment to ${name}`); };
}

/** The value a `value` node holds: a literal or an element reference. A literal of a kind not built raises its gap when read. */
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
      const v = decimal(Decimal.parse(lit.text));
      return () => v;
    }
    case 'elementReference':
      return compileRead(b, element, lit.text);
    default:
      return (fr) => { throw flowGap(fr, element, `${lit.name} as a value`); };
  }
}
