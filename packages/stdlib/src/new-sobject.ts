// SObjectType.newSObject: a blank record of a type, optionally with a record type and the fields' default values (cases sobjects/110-112).

import { defaultFormulaValue, fillFormulas } from './formula.ts';
import { emptyRollupValue } from './rollup.ts';
import { newDefaultsOf } from './order-of-execution/choose-plan.ts';
import { fillMarkedDefaults } from './order-of-execution/record-type-defaults.ts';
import { orgStore } from './org-store.ts';
import { runningUserId } from './userinfo.ts';
import { ApexException, Decimal, NotImplementedError, boolean, checkedId, decimal, fieldValue, findField, newSObject, ref, setField, sobjectOf, sobjectTypeName, string, type ApexObject, type FieldDescribe, type NativeContext, type RecordType, type SObjectDescribe, type Value } from '@napex/plugin-api';

/** `newSObject()`, `newSObject(Id)` (the record's own Id) and `newSObject(Id, Boolean)`; a null record type is the master one. */
export function newOfType(ctx: NativeContext, self: Value, args: readonly Value[]): Value {
  const d = describeOfType(ctx, self);
  const [recordType, loadDefaults] = args;
  if (args.length === 2 && loadDefaults === null) throw new ApexException('System.NullPointerException', 'Argument 2 cannot be null');
  const obj = newSObject(d);
  const s = sobjectOf(obj)!;
  // The record type asked for, and no other: not the running user's default, which the insert gives (case dml/361).
  let chosen: RecordType | null | undefined = null;
  if (recordType !== null && recordType !== undefined) {
    const text = recordType.t === 'String' ? recordType.v : '';
    if (args.length === 1) {
      // The one-argument form names the record itself: an Id of this type (cases sobjects/112, types/039).
      const idField = d.fields.find((f) => f.name === 'Id');
      if (!idField || (d.keyPrefix && !text.startsWith(d.keyPrefix))) throw new ApexException('System.SObjectException', `Invalid Id for ${d.name}`);
      setField(s, idField, checkedId(d, recordType));
      return ref(obj);
    }
    const found = d.recordTypes?.find((rt) => rt.id !== undefined && rt.id.slice(0, 15) === text.slice(0, 15));
    const field = d.fields.find((f) => f.name === 'RecordTypeId');
    // Master is no record type to ask for on an object that has others (case dml/361).
    if (!found || !field || (found.master && d.recordTypes!.some((rt) => !rt.master && rt.active))) throw new ApexException('System.SObjectException', 'Record Type is Unavailable');
    setField(s, field, string(found.id!));
    // An inactive one is not recorded: a default that reads it is a Gap, as on an insert.
    chosen = found.master ? null : found.active ? found : undefined;
  }
  if (loadDefaults?.t === 'Boolean' && loadDefaults.v) loadFieldDefaults(ctx, ref(obj), chosen);
  return ref(obj);
}

/** Gives a new record its fields' default values, for its record type (null is Master). */
export function loadFieldDefaults(ctx: NativeContext, record: Value, chosen: RecordType | null | undefined): void {
  const s = sobjectOf((record as { v: ApexObject }).v)!;
  const d = s.describe;
  for (const f of d.fields) {
    const v = defaultOf(ctx, d, f, chosen);
    if (v !== undefined) setField(s, f, fieldValue(d, f, v));
  }
  fillMarkedDefaults(d, s.fields, chosen);
  // What the object's plan fills on a saved record, a new record holds too (case sobjects/114).
  for (const [name, v] of Object.entries(newDefaultsOf(ctx, d.name))) {
    const f = findField(d, name);
    if (f && !s.fields.has(f.name.toLowerCase())) setField(s, f, fieldValue(d, f, v));
  }
  // A new record has no children: its COUNT and SUM roll-ups read 0, and its formulas are computed (case sobjects/111).
  for (const f of d.fields) {
    const v = f.rollup ? emptyRollupValue(f) : null;
    if (v !== null) s.fields.set(f.name.toLowerCase(), { name: f.name, value: v });
  }
  fillFormulas(ctx, s);
}

function describeOfType(ctx: NativeContext, self: Value): SObjectDescribe {
  if (self === null) throw new ApexException('System.NullPointerException', 'Attempt to de-reference a null object');
  const name = self.t === 'Ref' ? sobjectTypeName(self.v) : undefined;
  const d = name ? ctx.sobject(name) : undefined;
  if (!d) throw new NotImplementedError(`newSObject on ${name}, which the schema lacks`, ctx.loc);
  return d;
}

/** A field's declared default: a literal value, or a default formula (`'standard'`, `5`, `Today() + 7`, `$RecordType.Name`). A formula that gives nothing leaves the field unset (case dml/361). */
function defaultOf(ctx: NativeContext, d: SObjectDescribe, f: FieldDescribe, recordType: RecordType | null | undefined): Value | undefined {
  const raw = f.defaultValue ?? f.defaultValueFormula;
  // Where the field declares nothing, the store gives what the describe alone does: a checkbox is false, the owner is the running user (case sobjects/111: an Account has IsDeleted and OwnerId).
  if (raw === undefined) {
    const fromDescribe = orgStore(ctx).records.describeDefault(f, runningUserId(ctx));
    if (fromDescribe !== undefined) return fromDescribe;
  }
  if (raw === undefined || raw === null || raw === '') return undefined;
  if (typeof raw === 'boolean') return boolean(raw);
  if (typeof raw === 'number') return decimal(Decimal.parse(String(raw)));
  if (f.defaultValue !== undefined) return string(raw);
  const text = raw.trim();
  const quoted = /^'(.*)'$/s.exec(text);
  if (quoted) return string(quoted[1]!.replace(/\\'/g, "'"));
  if (/^(true|false)$/i.test(text)) return boolean(text.toLowerCase() === 'true');
  if (/^-?\d+(\.\d+)?$/.test(text)) return decimal(Decimal.parse(text));
  return defaultFormulaValue(ctx, d, f, recordType) ?? undefined;
}
