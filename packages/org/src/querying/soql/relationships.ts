// The query engine: the relationship names a query writes that the object may not have, in the joins of FROM and in a child subquery's paths (cases soql/239, 240).

import type { Asking } from '../querier.ts';
import { ApexException, findChildRelationship, findRelationship, relationshipType, type FieldDescribe, type Query, type SObjectDescribe } from '@napex/apex-model';

export function noRelationship(name: string): ApexException {
  return new ApexException(
    'System.QueryException',
    `Didn't understand relationship '${name}' in field path. If you are attempting to use a custom relationship, be sure to append the '__r' after the custom relationship name. Please reference your WSDL or the describe call for the appropriate names.`,
  );
}

export function noChildRelationship(name: string): ApexException {
  return new ApexException(
    'System.QueryException',
    `Didn't understand relationship '${name}' in FROM part of query call. If you are attempting to use a custom relationship, be sure to append the '__r' after the custom relationship name. Please reference your WSDL or the describe call for the appropriate names.`,
  );
}

export function joinedLookups(d: SObjectDescribe, q: Query): FieldDescribe[] {
  return (q.joins ?? []).flatMap((join) => findRelationship(d, join.path[0]!) ?? []);
}

export function checkRelationshipNames(at: Asking, d: SObjectDescribe, q: Query): void {
  for (const join of q.joins ?? []) {
    let from: SObjectDescribe | undefined = d;
    for (const name of join.path) {
      const lookup: ReturnType<typeof findRelationship> = from && findRelationship(from, name);
      if (!lookup) throw noRelationship(join.written);
      from = at.sobject(relationshipType(lookup));
    }
  }
  for (const s of q.select) {
    if (s.kind !== 'children') continue;
    const rel = findChildRelationship(d, s.query.from.slice(s.query.from.indexOf('.') + 1));
    const child = rel && at.sobject(rel.childSObject);
    if (!child) continue;
    for (const column of s.query.select) {
      if (column.kind !== 'field' || column.path.length < 2) continue;
      const head = column.path[0]!;
      if (head.toLowerCase() !== child.name.toLowerCase() && !findRelationship(child, head)) throw noRelationship(head);
    }
  }
}
