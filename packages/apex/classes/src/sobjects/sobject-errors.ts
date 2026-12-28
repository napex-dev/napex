// SObject errors and parent records: addError, hasErrors, getErrors (cases sobjects/056-069), getSObject and putSObject (cases sobjects/061-065, 070).

import { errorValue } from '../database/database-results.ts';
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
} from '@napex/apex-model';
import { addErrorShowsOnPage } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';
import { addPageError } from '../visualforce/visualforce.ts';


const stateOf = (self: Value): SObjectState => {
  const s = self?.t === 'Ref' ? sobjectOf(self.v) : undefined;
  if (!s) throw new Error('SObject method on a value that is no SObject');
  return s;
};

export function addRecordError(ctx: NativeContext, self: Value, field: string | null, msg: Value): void {
  if (msg === null) throw nullArgument();
  const text = msg.t === 'String' ? msg.v : ctx.toString(ctx.call(msg, 'getMessage', []));
  const s = stateOf(self);
  putRecordError(s, field, text);
  if (addErrorShowsOnPage(orgRun(ctx), ctx.runningTest())) addPageError(ctx, text, field !== null);
}

export function addExceptionError(ctx: NativeContext, self: Value, exception: Value): void {
  if (exception === null) throw new ApexException('System.NullPointerException', 'Attempt to de-reference a null object');
  addRecordError(ctx, self, null, exception);
}

export function errorField(self: Value, token: Value): string {
  const s = stateOf(self);
  const t = token?.t === 'Ref' ? sobjectFieldOf(token.v) : undefined;
  const f = t ? findField(s.describe, t.field) : undefined;
  if (!f) throw new ApexException('System.SObjectException', `Invalid field ${t?.field ?? ''} for ${s.describe.name}`);
  return f.name;
}

export function errorFieldNamed(self: Value, name: Value): string | null {
  if (name === null) return null;
  const s = stateOf(self);
  const given = name.t === 'String' ? name.v : '';
  const f = findField(s.describe, given);
  if (!f) throw new ApexException('System.SObjectException', `No field found with name: ${given}`);
  return f.name;
}

export const hasErrors = (self: Value): Value => boolean((stateOf(self).errors?.length ?? 0) > 0);

const fieldKey = (e: { fields: string[] }): string => (e.fields[0] ?? '').toLowerCase();

export const getErrors = (ctx: NativeContext, self: Value): Value => {
  const byField = [...(stateOf(self).errors ?? [])].sort((a, b) => fieldKey(a).localeCompare(fieldKey(b)));
  return ctx.listOf('Database.Error', byField.map((e) => errorValue(ctx, { code: 'FIELD_CUSTOM_VALIDATION_EXCEPTION', message: e.message, fields: e.fields })));
};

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
