// Child records of a queried SObject: getSObjects (case soql/080).

import { ApexException, findChildRelationship, nullArgument, sobjectOf, type SObjectState, type Value } from '@napex/plugin-api';


/**
 * `record.getSObjects('Children__r')`: the child list a subquery filled. A name that is no child relationship of the
 * object is refused, and so is a relationship a queried row did not select (case soql/100); a new record has none: null.
 */
export function childRecords(self: Value, name: Value): Value {
  const s: SObjectState | undefined = self?.t === 'Ref' ? sobjectOf(self.v) : undefined;
  if (!s) throw new Error('SObject method on a value that is no SObject');
  if (name === null) throw nullArgument();
  const key = (name.t === 'String' ? name.v : '').toLowerCase();
  if (s.describe.childRelationships) {
    const rel = findChildRelationship(s.describe, key);
    if (!rel) throw new ApexException('System.SObjectException', `Invalid aggregate relationship ${name.t === 'String' ? name.v : ''} for ${s.describe.name}`);
    if (s.queried && !s.queried.has(key)) throw new ApexException('System.SObjectException', `SObject row was retrieved via SOQL without querying the requested field: ${s.describe.name}.${rel.relationshipName}`);
  }
  // A subquery that found no children leaves nothing for getSObjects to return: null (case soql/144), where the property is an empty list.
  const found = s.children.get(key)?.value ?? null;
  return found?.t === 'Ref' && (found.v.native as { items?: unknown[] } | undefined)?.items?.length === 0 ? null : found;
}
