// Security.stripInaccessible and its SObjectAccessDecision (cases tests/Tst_FieldAccess, Tst_UserModeAccess; docs/explanation/design/access.md): the records without the fields the running user may not read, create or update.

import { ApexException, NotImplementedError, copySObjectState, definePlugin, findField, ref, sobjectOf, string, integer, type ApexObject, type FieldDescribe, type NativeContext, type SObjectState, type Value } from '@napex/plugin-api';
import { accessView, type AccessView } from './access-view.ts';

const ACCESS_TYPES = ['CREATABLE', 'READABLE', 'UPDATABLE', 'UPSERTABLE'];
const DECISION = 'SObjectAccessDecision';

interface Decision {
  records: Value[];
  removed: Map<string, Set<string>>;
  modified: Set<number>;
}

const STRING = { name: 'String', args: [] };

function stripInaccessible(ctx: NativeContext, type: Value, records: Value, enforceRoot: boolean): Value {
  if (type === null || records === null) throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
  const access = ctx.enumName((type as { v: ApexObject }).v)!;
  const items = ((records as { v: ApexObject }).v.native as { items?: Value[] }).items ?? [];
  const decision: Decision = { records: [], removed: new Map(), modified: new Set() };
  const mine = accessView(ctx);
  items.forEach((item, index) => {
    const s = item?.t === 'Ref' ? sobjectOf(item.v) : undefined;
    if (item?.t === 'Ref' && item.v.type.name === 'AggregateResult') throw new ApexException('System.InvalidParameterValueException', 'AggregateResult SObject types are not supported');
    if (!item || item.t !== 'Ref' || !s) throw new ApexException('System.NullPointerException', 'Attempt to de-reference a null object');
    if (enforceRoot && !objectAllowed(mine, access, s.describe)) throw new ApexException('System.NoAccessException', 'No access to entity');
    decision.records.push(ref({ type: item.v.type, fields: new Map(), native: stripped(ctx, mine, access, s, decision, index) }));
  });
  return ctx.newObject({ name: DECISION, args: [] }, decision);
}

const objectAllowed = (mine: AccessView, access: string, d: SObjectState['describe']): boolean =>
  access === 'READABLE' ? mine.canObject(d, 'read') : access === 'CREATABLE' ? mine.canObject(d, 'create') : access === 'UPDATABLE' ? mine.canObject(d, 'edit') : mine.canObject(d, 'create') && mine.canObject(d, 'edit');

/** Whether the schema lets the access type touch the field at all: a formula or a master-detail field that cannot be moved is no creatable or updatable field of anyone's (case tests/Tst_FieldAccessRelations). */
const schemaAllows = (access: string, f: FieldDescribe): boolean => access === 'READABLE' || (access === 'CREATABLE' ? !!f.createable : access === 'UPDATABLE' ? !!f.updateable : !!f.createable && !!f.updateable);

/**
 * A copy of the record without the fields the running user may not have for the access type. The strip never refuses a queried row: the field it removes is one the
 * copy no longer has queried, so reading it throws (cases tests/Tst_FieldAccess). The parents and children the record holds are stripped the same way, by their own
 * objects (case tests/Tst_FieldAccessRelations); what is removed from them is listed by their object, and the root's index is the one modified.
 */
function stripped(ctx: NativeContext, mine: AccessView, access: string, s: SObjectState, decision: Decision, index: number): SObjectState {
  const d = s.describe;
  const allowed = objectAllowed(mine, access, d);
  const op = access === 'READABLE' ? 'read' : 'edit';
  const copy = copySObjectState(s, (v) => v);
  for (const slot of [...s.fields.values()]) {
    const f = findField(d, slot.name);
    if (!f || f.name.toLowerCase() === 'id' || (allowed && schemaAllows(access, f) && mine.canField(d, f, op, true))) continue;
    copy.fields.delete(f.name.toLowerCase());
    copy.queried?.delete(f.name.toLowerCase());
    (decision.removed.get(d.name) ?? decision.removed.set(d.name, new Set()).get(d.name)!).add(f.name);
    decision.modified.add(index);
  }
  for (const [key, slot] of copy.parents) {
    const parent = slot.value?.t === 'Ref' ? sobjectOf(slot.value.v) : undefined;
    if (!parent) continue;
    if (!objectAllowed(mine, access, parent.describe)) throw new NotImplementedError(`Security.stripInaccessible of a parent record of ${parent.describe.name}, which the user may not ${access.toLowerCase()}`, ctx.loc);
    copy.parents.set(key, { name: slot.name, value: ref({ type: (slot.value as { v: ApexObject }).v.type, fields: new Map(), native: stripped(ctx, mine, access, parent, decision, index) }) });
  }
  for (const [key, slot] of copy.children) {
    const list = slot.value?.t === 'Ref' ? slot.value.v : undefined;
    const items = ((list?.native as { items?: Value[] } | undefined)?.items ?? []).map((item) => (item?.t === 'Ref' ? sobjectOf(item.v) : undefined));
    if (!list || !items.length) continue;
    const made = ctx.construct(list.type, []);
    for (const child of items) {
      if (!child) continue;
      // Child records of an object the user may not have are dropped: the list stays, empty, and nothing is reported removed (case tests/Tst_FieldAccessRelations).
      if (!objectAllowed(mine, access, child.describe)) continue;
      // The lookup a subquery adds to its rows is not one the query selected: the strip neither keeps nor reports it (case tests/Tst_FieldAccessRelations).
      const view = copySObjectState(child, (v) => v);
      for (const [name, field] of [...view.fields]) if (findField(child.describe, field.name)?.referenceTo?.includes(d.name)) view.fields.delete(name);
      const kept = stripped(ctx, mine, access, view, decision, index);
      ctx.call(made, 'add', [ref({ type: { name: child.describe.name, args: [] }, fields: new Map(), native: kept })]);
    }
    copy.children.set(key, { name: slot.name, value: made });
  }
  return copy;
}

const decisionOf = (self: Value): Decision => (self as { v: { native: Decision } }).v.native;

export const securityPlugin = definePlugin({
  name: 'stdlib/security',
  register(r) {
    r.defineClass('AccessType', { namespace: 'System', enumValues: ACCESS_TYPES });
    r.defineClass('Security', {
      namespace: 'System',
      statics: {
        stripInaccessible: [
          { params: ['AccessType', 'List<SObject>'], returns: DECISION, impl: (ctx, [t, rs]) => stripInaccessible(ctx, t ?? null, rs ?? null, true) },
          { params: ['AccessType', 'List<SObject>', 'Boolean'], returns: DECISION, impl: (ctx, [t, rs, enforce]) => stripInaccessible(ctx, t ?? null, rs ?? null, enforce?.t === 'Boolean' ? enforce.v : true) },
        ],
      },
    });
    r.defineClass(DECISION, {
      namespace: 'System',
      instance: {
        getRecords: {
          params: [],
          returns: 'List<SObject>',
          impl: (ctx, self) => {
            // The list is of the records' own type when they share one (case auth/006).
            const names = new Set(decisionOf(self).records.map((rec) => (rec?.t === 'Ref' ? rec.v.type.name : 'SObject')));
            const list = ctx.construct({ name: 'List', args: [{ name: names.size === 1 ? [...names][0]! : 'SObject', args: [] }] }, []);
            for (const rec of decisionOf(self).records) ctx.call(list, 'add', [rec]);
            return list;
          },
        },
        getRemovedFields: {
          params: [],
          returns: 'Map<String,Set<String>>',
          impl: (ctx, self) => {
            const map = ctx.construct({ name: 'Map', args: [STRING, { name: 'Set', args: [STRING] }] }, []);
            for (const [object, fields] of decisionOf(self).removed) {
              const set = ctx.construct({ name: 'Set', args: [STRING] }, []);
              for (const f of fields) ctx.call(set, 'add', [string(f)]);
              ctx.call(map, 'put', [string(object), set]);
            }
            return map;
          },
        },
        getModifiedIndexes: {
          params: [],
          returns: 'Set<Integer>',
          impl: (ctx, self) => {
            const set = ctx.construct({ name: 'Set', args: [{ name: 'Integer', args: [] }] }, []);
            for (const i of decisionOf(self).modified) ctx.call(set, 'add', [integer(i)]);
            return set;
          },
        },
      },
    });
  },
});
