// SObject errors and parent records: addError, hasErrors, getErrors (cases sobjects/056-069), getSObject and putSObject (cases sobjects/061-065, 070).

import {
  ApexException,
  boolean,
  findField,
  findRelationship,
  nullArgument,
  putRecordError,
  readParent,
  relationshipType,
  setParent,
  getParent,
  sobjectFieldOf,
  sobjectOf,
  type FieldDescribe,
  type NativeContext,
  type SObjectState,
  type Value,
} from '@napex/plugin-api';
import { errorValue, listOf } from './database-results.ts';
import { addPageError } from './visualforce.ts';


const stateOf = (self: Value): SObjectState => {
  const s = self?.t === 'Ref' ? sobjectOf(self.v) : undefined;
  if (!s) throw new Error('SObject method on a value that is no SObject');
  return s;
};

/** `record.addError(msg)`, `addError(msg, escape)`, `addError(exception)`, `addError(field, msg)`. */
export function addRecordError(ctx: NativeContext, self: Value, field: string | null, msg: Value): void {
  if (msg === null) throw nullArgument();
  // An exception's message (case sobjects/067).
  const text = msg.t === 'String' ? msg.v : ctx.toString(ctx.call(msg, 'getMessage', []));
  const s = stateOf(self);
  putRecordError(s, field, text);
  // Outside a trigger, the error is also a message of the page (case tests/Tst_AddErrorOnPage).
  if (ctx.runningTest() && !ctx.callStack().some((f) => f.name?.startsWith('Trigger.'))) addPageError(ctx, text, field !== null);
}

/** The field a `Schema.SObjectField` token or a name stands for, on this record's type. */
export function errorField(self: Value, token: Value): string {
  const s = stateOf(self);
  const t = token?.t === 'Ref' ? sobjectFieldOf(token.v) : undefined;
  const f = t ? findField(s.describe, t.field) : undefined;
  if (!f) throw new ApexException('System.SObjectException', `Invalid field ${t?.field ?? ''} for ${s.describe.name}`);
  return f.name;
}

/** The field a name stands for, case-insensitively, on this record's type: no field at all for null (case sobjects/123). A relationship path is not a field. */
export function errorFieldNamed(self: Value, name: Value): string | null {
  if (name === null) return null;
  const s = stateOf(self);
  const given = name.t === 'String' ? name.v : '';
  const f = findField(s.describe, given);
  if (!f) throw new ApexException('System.SObjectException', `No field found with name: ${given}`);
  return f.name;
}

export const hasErrors = (self: Value): Value => boolean((stateOf(self).errors?.length ?? 0) > 0);

export const getErrors = (ctx: NativeContext, self: Value): Value =>
  listOf(ctx, 'Database.Error', (stateOf(self).errors ?? []).map((e) => errorValue(ctx, { code: 'FIELD_CUSTOM_VALIDATION_EXCEPTION', message: e.message, fields: e.fields })));

/** The lookup a relationship name or field token stands for (cases sobjects/063, 065, 070). */
function lookup(s: SObjectState, name: Value): FieldDescribe {
  const token = name?.t === 'Ref' ? sobjectFieldOf(name.v) : undefined;
  if (token) {
    const f = findField(s.describe, token.field);
    if (!f?.relationshipName || !f.referenceTo?.length) throw new ApexException('System.SObjectException', `${s.describe.name}.${token.field} is not a relationship`);
    return f;
  }
  if (name === null) throw nullArgument();
  const given = name.t === 'String' ? name.v : '';
  const f = findRelationship(s.describe, given);
  if (!f) throw new ApexException('System.SObjectException', `Invalid relationship ${given} for ${s.describe.name}`);
  return f;
}

export function getParentRecord(self: Value, name: Value): Value {
  const s = stateOf(self);
  return readParent(s, lookup(s, name));
}

/** Returns the parent record the relationship held before (case sobjects/062). */
export function putParentRecord(self: Value, name: Value, parent: Value): Value {
  const s = stateOf(self);
  const f = lookup(s, name);
  const type = relationshipType(f);
  const given = parent?.t === 'Ref' ? sobjectOf(parent.v) : undefined;
  if (parent !== null && (!given || (type !== 'SObject' && given.describe.name.toLowerCase() !== type.toLowerCase()))) {
    throw new ApexException('System.SObjectException', `Illegal assignment from ${given?.describe.name ?? 'Object'} to ${s.describe.name}`);
  }
  const old = getParent(s, f);
  setParent(s, f, parent);
  return old;
}
