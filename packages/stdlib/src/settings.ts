// Custom settings (cases settings/*): `Sb_Hier__c.getOrgDefaults()`, `getInstance()`, `getValues(Id)` and
// `Sb_List__c.getAll()` over the records of the run's in-memory org. The runtime routes the static call to this
// hidden class, giving the type's name as the first argument.

import {
  ApexException,
  CUSTOM_SETTING_CLASS,
  Decimal,
  decimal,
  definePlugin,
  findField,
  newSObject,
  ref,
  sobjectOf,
  string,
  type ApexObject,
  type FieldDescribe,
  type NativeContext,
  type SObjectDescribe,
  type Slot,
  type Value,
} from '@napex/plugin-api';
import { readOnlyMap } from './collections.ts';
import { orgStore, type StoredRecord } from './org-store.ts';
import { ORGANIZATION_ID, ownUserId } from './userinfo.ts';

const KEY = { name: 'CustomSettingObjects' };
/** Fields the owner of a record fixes: a fallback never takes them from a less specific record. */
const OWN = new Set(['id', 'setupownerid']);

/** A hierarchy setting's Name is optional; a list setting's is its key (the describe says no more). */
function isHierarchy(d: SObjectDescribe): boolean {
  return findField(d, 'Name')?.nillable === true;
}

function typeOf(ctx: NativeContext, t: Value): SObjectDescribe {
  return ctx.sobject((t as { v: string }).v)!;
}

function text(r: StoredRecord | undefined, field: string): string | null {
  const v = r?.fields.get(field)?.value;
  return v === null || v === undefined ? null : (v as { v: string }).v;
}

/** A number as the org reads it back from storage: a Number field has at least one decimal place, 7 is 7.0 (cases settings/002, 007). */
function stored(ctx: NativeContext, d: SObjectDescribe, name: string, v: Value): Value {
  const type = findField(d, name)?.type;
  if (v === null || v.t !== 'Decimal' || !['double', 'currency', 'percent'].includes(type ?? '')) return v;
  return /^-?\d+$/.test(ctx.toString(v)) ? decimal(Decimal.fromDouble(v.v.toNumber())) : v;
}

function copySlots(ctx: NativeContext, r: StoredRecord): Map<string, Slot> {
  return new Map([...r.fields].map(([k, f]) => [k, { name: f.name, value: stored(ctx, r.describe, f.name, f.value) }]));
}

/** A fresh record: the caller may change it without touching the org. */
function fresh(d: SObjectDescribe, slots: Map<string, Slot> = new Map()): ApexObject {
  const obj = newSObject(d);
  for (const [k, slot] of slots) sobjectOf(obj)!.fields.set(k, slot);
  return obj;
}

/** The record set for an owner (user, profile or organization), if any. */
function ownedBy(ctx: NativeContext, d: SObjectDescribe, owner: string): StoredRecord | undefined {
  return orgStore(ctx).records.rowsOf(d).find((r) => text(r, 'setupownerid') === owner);
}

function invalidOwner(id: string): ApexException {
  return new ApexException('System.InvalidParameterValueException', `Invalid SetupOwner for Custom Settings: ${id}`);
}

/** The owners a record may belong to for an Id, most specific first: a user's profile comes between user and organization. */
function chain(ctx: NativeContext, id: string): string[] {
  const prefix = id.slice(0, 3).toLowerCase();
  if (prefix === '005') {
    const profile = text(orgStore(ctx).records.get(id), 'profileid');
    return profile ? [id, profile, ORGANIZATION_ID] : [id, ORGANIZATION_ID];
  }
  if (prefix === '00e') return [id, ORGANIZATION_ID];
  if (prefix === '00d') return [id];
  throw invalidOwner(id);
}

/** The most specific record of the chain, each of its empty fields taken from the next one that has a value (case settings/009). */
function instance(ctx: NativeContext, d: SObjectDescribe, owners: string[], emptyOwner: string): Value {
  const found = owners.map((o) => ownedBy(ctx, d, o)).filter((r): r is StoredRecord => r !== undefined);
  if (!found.length) return ref(fresh(d, new Map([['setupownerid', { name: 'SetupOwnerId', value: string(emptyOwner) }]])));
  const slots = copySlots(ctx, found[0]!);
  for (const next of found.slice(1)) {
    for (const [k, f] of next.fields) {
      const own = slots.get(k);
      if (!OWN.has(k) && f.value !== null && (own === undefined || own.value === null)) slots.set(k, { name: f.name, value: stored(ctx, next.describe, f.name, f.value) });
    }
  }
  return ref(fresh(d, slots));
}

/** A field of a hierarchy setting for a user, as `getInstance(userId)` reads it: the most specific owner's value that is not empty; a checkbox no record sets is false (`$Setup` in a formula, case dml/142). */
export function hierarchySettingValue(ctx: NativeContext, d: SObjectDescribe, f: FieldDescribe, userId: string): Value {
  for (const owner of chain(ctx, userId)) {
    const value = ownedBy(ctx, d, owner)?.fields.get(f.name.toLowerCase())?.value ?? null;
    if (value !== null) return stored(ctx, d, f.name, value);
  }
  return f.type === 'boolean' ? { t: 'Boolean', v: false } : null;
}

/** A list setting's records are handed out as the same objects each time, within a run (case settings/008). */
function shared(ctx: NativeContext, d: SObjectDescribe, r: StoredRecord): ApexObject {
  const cache = ctx.runState(KEY, () => new Map<string, { sig: string; obj: ApexObject }>());
  const sig = [...r.fields.values()].map((f) => `${f.name}=${ctx.toString(f.value)}`).join('\u0000');
  const id = text(r, 'id')!;
  const hit = cache.get(id);
  if (hit && hit.sig === sig) return hit.obj;
  const obj = fresh(d, copySlots(ctx, r));
  cache.set(id, { sig, obj });
  return obj;
}

const arg = (v: Value | undefined): string | null => (v === null || v === undefined ? null : (v as { v: string }).v);

/** `getInstance(String)` and `getValues(String)` of a list setting: by Name, case-sensitively (case settings/007). */
function byName(ctx: NativeContext, d: SObjectDescribe, name: string | null): Value {
  const rec = name === null ? undefined : orgStore(ctx).records.rowsOf(d).find((x) => text(x, 'name') === name);
  return rec ? ref(shared(ctx, d, rec)) : null;
}

export const settingsPlugin = definePlugin({
  name: 'stdlib/settings',
  register(r) {
    r.defineClass(CUSTOM_SETTING_CLASS, {
      namespace: 'System',
      statics: {
        getOrgDefaults: [
          {
            params: ['String'],
            returns: 'SObject',
            impl: (ctx: NativeContext, [t]: Value[]) => {
              const d = typeOf(ctx, t!);
              const rec = ownedBy(ctx, d, ORGANIZATION_ID);
              return ref(fresh(d, rec ? copySlots(ctx, rec) : new Map()));
            },
          },
        ],
        getInstance: [
          {
            params: ['String'],
            returns: 'SObject',
            impl: (ctx: NativeContext, [t]: Value[]) => instance(ctx, typeOf(ctx, t!), chain(ctx, ownUserId(ctx)), ownUserId(ctx)),
          },
          {
            params: ['String', 'Object'],
            returns: 'SObject',
            impl: (ctx: NativeContext, [t, key]: Value[]) => {
              const d = typeOf(ctx, t!);
              const k = arg(key);
              if (!isHierarchy(d)) return byName(ctx, d, k);
              // A null Id gives an empty record, not an error (case settings/005).
              if (k === null) return ref(fresh(d));
              return instance(ctx, d, chain(ctx, k), k);
            },
          },
        ],
        getValues: [
          {
            params: ['String', 'Object'],
            returns: 'SObject',
            impl: (ctx: NativeContext, [t, key]: Value[]) => {
              const d = typeOf(ctx, t!);
              const k = arg(key);
              if (!isHierarchy(d)) return byName(ctx, d, k);
              const rec = ownedBy(ctx, d, (chain(ctx, k ?? ''), k!));
              return rec ? ref(fresh(d, copySlots(ctx, rec))) : null;
            },
          },
        ],
        getAll: [
          {
            params: ['String'],
            returns: 'Map<String,SObject>',
            impl: (ctx: NativeContext, [t]: Value[]) => {
              const d = typeOf(ctx, t!);
              const entries = orgStore(ctx).records.rowsOf(d).map((rec): [Value, Value] => [string(text(rec, 'name') ?? ''), ref(shared(ctx, d, rec))]);
              return readOnlyMap(ctx, { name: 'String', args: [] }, { name: d.name, args: [] }, entries, true);
            },
          },
        ],
      },
    });
  },
});
