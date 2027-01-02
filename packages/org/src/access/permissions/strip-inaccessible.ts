// What Security.stripInaccessible leaves of a list of records for the running user, and what it took away (cases tests/Tst_FieldAccess, Tst_UserModeAccess; docs/explanation/design/access.md).

import { ApexException, NotImplementedError, copySObjectState, findField, ref, sobjectOf, type ApexObject, type ApexType, type SObjectState, type SourceLoc, type Value, refusePartialChildren } from '@napex/apex-model';
import type { AccessView } from '../access-view.ts';
import { keepsField, keepsObject, type AccessType } from './inaccessible.ts';

export interface AccessDecision {
  records: Value[];
  removed: Map<string, Set<string>>;
  modified: Set<number>;
}

interface Stripping {
  mine: AccessView;
  access: AccessType;
  decision: AccessDecision;
  listOf: (type: ApexType, records: Value[]) => Value;
  loc: SourceLoc;
}

export function stripInaccessible(mine: AccessView, access: AccessType, items: Value[], enforceRoot: boolean, listOf: Stripping['listOf'], loc: SourceLoc): AccessDecision {
  const decision: AccessDecision = { records: [], removed: new Map(), modified: new Set() };
  items.forEach((item, index) => {
    const s = item?.t === 'Ref' ? sobjectOf(item.v) : undefined;
    if (item?.t === 'Ref' && item.v.type.name === 'AggregateResult') throw new ApexException('System.InvalidParameterValueException', 'AggregateResult SObject types are not supported');
    if (!item || item.t !== 'Ref' || !s) throw new ApexException('System.NullPointerException', 'Attempt to de-reference a null object');
    if (enforceRoot && !keepsObject(mine, access, s.describe)) throw new ApexException('System.NoAccessException', 'No access to entity');
    decision.records.push(ref({ type: item.v.type, fields: new Map(), native: stripped({ mine, access, decision, listOf, loc }, s, index) }));
  });
  return decision;
}

function stripped(run: Stripping, s: SObjectState, index: number): SObjectState {
  const { mine, access, decision } = run;
  const d = s.describe;
  const copy = copySObjectState(s, (v) => v);
  for (const slot of [...s.fields.values()]) {
    const f = findField(d, slot.name);
    if (!f || f.name.toLowerCase() === 'id' || keepsField(mine, access, d, f)) continue;
    copy.fields.delete(f.name.toLowerCase());
    copy.queried?.delete(f.name.toLowerCase());
    (decision.removed.get(d.name) ?? decision.removed.set(d.name, new Set()).get(d.name)!).add(f.name);
    decision.modified.add(index);
  }
  for (const [key, slot] of copy.parents) {
    const parent = slot.value?.t === 'Ref' ? sobjectOf(slot.value.v) : undefined;
    if (!parent) continue;
    if (!keepsObject(mine, access, parent.describe)) throw new NotImplementedError(`Security.stripInaccessible of a parent record of ${parent.describe.name}, which the user may not ${access.toLowerCase()}`, run.loc);
    copy.parents.set(key, { name: slot.name, value: ref({ type: (slot.value as { v: ApexObject }).v.type, fields: new Map(), native: stripped(run, parent, index) }) });
  }
  refusePartialChildren(copy, 'Security.stripInaccessible', run.loc);
  for (const [key, slot] of copy.children) {
    const list = slot.value?.t === 'Ref' ? slot.value.v : undefined;
    const items = ((list?.native as { items?: Value[] } | undefined)?.items ?? []).map((item) => (item?.t === 'Ref' ? sobjectOf(item.v) : undefined));
    if (!list || !items.length) continue;
    const kept: Value[] = [];
    for (const child of items) {
      if (!child) continue;
      if (!keepsObject(mine, access, child.describe)) continue;
      const view = copySObjectState(child, (v) => v);
      for (const [name, field] of [...view.fields]) if (findField(child.describe, field.name)?.referenceTo?.includes(d.name)) view.fields.delete(name);
      kept.push(ref({ type: { name: child.describe.name, args: [] }, fields: new Map(), native: stripped(run, view, index) }));
    }
    copy.children.set(key, { name: slot.name, value: run.listOf(list.type, kept) });
  }
  return copy;
}
