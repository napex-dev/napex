// SObjectType.newSObject: a blank record of a type, optionally with a record type and the fields' default values (cases sobjects/110-112).

import { saveHost } from '../apex-host/index.ts';
import { loadFieldDefaults } from '@napex/org/saving';
import { ApexException, NotImplementedError, checkedId, newSObject, ref, setField, sobjectOf, sobjectTypeName, string, type NativeContext, type RecordType, type SObjectDescribe, type Value } from '@napex/apex-model';

export function newOfType(ctx: NativeContext, self: Value, args: readonly Value[]): Value {
  const d = describeOfType(ctx, self);
  const [recordType, loadDefaults] = args;
  if (args.length === 2 && loadDefaults === null) throw new ApexException('System.NullPointerException', 'Argument 2 cannot be null');
  const obj = newSObject(d);
  const s = sobjectOf(obj)!;
  let chosen: RecordType | null | undefined = null;
  if (recordType !== null && recordType !== undefined) {
    const text = recordType.t === 'String' ? recordType.v : '';
    if (args.length === 1) {
      const idField = d.fields.find((f) => f.name === 'Id');
      if (!idField || (d.keyPrefix && !text.startsWith(d.keyPrefix))) throw new ApexException('System.SObjectException', `Invalid Id for ${d.name}`);
      setField(s, idField, checkedId(d, recordType));
      return ref(obj);
    }
    const found = d.recordTypes?.find((rt) => rt.id !== undefined && rt.id.slice(0, 15) === text.slice(0, 15));
    const field = d.fields.find((f) => f.name === 'RecordTypeId');
    if (!found || !field || (found.master && d.recordTypes!.some((rt) => !rt.master && rt.active))) throw new ApexException('System.SObjectException', 'Record Type is Unavailable');
    setField(s, field, string(found.id!));
    chosen = found.master ? null : found.active ? found : undefined;
  }
  if (loadDefaults?.t === 'Boolean' && loadDefaults.v) loadFieldDefaults(saveHost(ctx), ref(obj), chosen);
  return ref(obj);
}

function describeOfType(ctx: NativeContext, self: Value): SObjectDescribe {
  if (self === null) throw new ApexException('System.NullPointerException', 'Attempt to de-reference a null object');
  const name = self.t === 'Ref' ? sobjectTypeName(self.v) : undefined;
  const d = name ? ctx.sobject(name) : undefined;
  if (!d) throw new NotImplementedError(`newSObject on ${name}, which the schema lacks`, ctx.loc, 'project-data');
  return d;
}
