// The query engine: the relationship names a query writes that the object may not have, in the joins of FROM and in a child subquery's paths (cases soql/239, 240).

import { ApexException, findChildRelationship, findRelationship, relationshipType, type FieldDescribe, type NativeContext, type Query, type SObjectDescribe } from '@napex/plugin-api';

export function noRelationship(name: string): ApexException {
  return new ApexException(
    'System.QueryException',
    `Didn't understand relationship '${name}' in field path. If you are attempting to use a custom relationship, be sure to append the '__r' after the custom relationship name. Please reference your WSDL or the describe call for the appropriate names.`,
  );
}

/** The lookup fields of the object that FROM joins through: the org's rows hold them before the selected fields (case soql/240). */
export function joinedLookups(d: SObjectDescribe, q: Query): FieldDescribe[] {
  return (q.joins ?? []).flatMap((join) => findRelationship(d, join.path[0]!) ?? []);
}

/** Refuses a join, or a child subquery's path, whose first step the object does not have. */
export function checkRelationshipNames(ctx: NativeContext, d: SObjectDescribe, q: Query): void {
  for (const join of q.joins ?? []) {
    let at: SObjectDescribe | undefined = d;
    for (const name of join.path) {
      const lookup: ReturnType<typeof findRelationship> = at && findRelationship(at, name);
      if (!lookup) throw noRelationship(join.written);
      at = ctx.sobject(relationshipType(lookup));
    }
  }
  for (const s of q.select) {
    if (s.kind !== 'children') continue;
    const rel = findChildRelationship(d, s.query.from.slice(s.query.from.indexOf('.') + 1));
    const child = rel && ctx.sobject(rel.childSObject);
    if (!child) continue; // the engine reports the child relationship itself
    for (const column of s.query.select) {
      if (column.kind !== 'field' || column.path.length < 2) continue;
      const head = column.path[0]!;
      if (head.toLowerCase() !== child.name.toLowerCase() && !findRelationship(child, head)) throw noRelationship(head);
    }
  }
}
