// Child records of a queried SObject: getSObjects (case soql/080).

import { ApexException, checkComplete, findChildRelationship, nullArgument, sobjectOf, type NativeContext, type SObjectState, type Value } from '@napex/apex-model';

export function childRecords(ctx: NativeContext, self: Value, name: Value): Value {
  const s: SObjectState | undefined = self?.t === 'Ref' ? sobjectOf(self.v) : undefined;
  if (!s) throw new Error('SObject method on a value that is no SObject');
  if (name === null) throw nullArgument();
  const key = (name.t === 'String' ? name.v : '').toLowerCase();
  if (s.describe.childRelationships) {
    const rel = findChildRelationship(s.describe, key);
    if (!rel) throw new ApexException('System.SObjectException', `Invalid aggregate relationship ${name.t === 'String' ? name.v : ''} for ${s.describe.name}`);
    if (s.queried && !s.queried.has(key)) throw new ApexException('System.SObjectException', `SObject row was retrieved via SOQL without querying the requested field: ${s.describe.name}.${rel.relationshipName}`);
  }
  checkComplete(s, key, ctx.loc);
  const found = s.children.get(key)?.value ?? null;
  return ctx.items(found)?.length === 0 ? null : found;
}
