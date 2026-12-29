// Checker: the fields a query or an expression reaches that the schema lacks, noted for `napex check` beside the problems (a run reports only the problems).

import type * as A from '@napex/apex-parser';
import { dateFunctionOf, findChildRelationship, findRelationship, relationshipType, type SObjectDescribe } from '@napex/apex-model';
import type { Checker } from '../checker.ts';
import { field, sobjectDescribe } from '../database/soql.ts';

export function noteMissingField(ck: Checker, object: string, name: string, loc: A.Loc): void {
  const lookup = name.replace(/__r$/i, '__c');
  ck.missingFields.push({ object, field: lookup, loc, ...(lookup !== name && { written: name }) });
}

function walkPath(ck: Checker, d: SObjectDescribe, path: string[], loc: A.Loc): void {
  let at: SObjectDescribe | undefined = d;
  for (const [i, name] of path.entries()) {
    if (!at || at.partial) return;
    if (i === path.length - 1) {
      if (!field(ck, at, name)) noteMissingField(ck, at.name, name, loc);
      return;
    }
    const rel = findRelationship(at, name);
    if (!rel) {
      if (/__r$/i.test(name) && !findChildRelationship(at, name)) noteMissingField(ck, at.name, name, loc);
      return;
    }
    if (rel.referenceTo?.length !== 1) return;
    at = sobjectDescribe(ck, relationshipType(rel));
  }
}

export function noteQueryFields(ck: Checker, e: Pick<A.SoqlExpr, 'loc'>, q: A.SoqlQuery, d: SObjectDescribe | undefined): void {
  if (!d || d.partial) return;
  const note = (path: string[] | undefined) => {
    if (path?.length && !dateFunctionOf(path)) walkPath(ck, d, path, e.loc);
  };
  for (const s of q.select) if (s.kind === 'field' || s.kind === 'aggregate') note(s.path);
  const conds = (c: A.SoqlCondition | undefined): void => {
    if (!c) return;
    if (c.kind === 'compare') note(c.path);
    else if (c.kind === 'not') conds(c.item);
    else c.items.forEach(conds);
  };
  conds(q.where);
  q.groupBy?.forEach(note);
  for (const o of q.orderBy) note(o.path);
}
