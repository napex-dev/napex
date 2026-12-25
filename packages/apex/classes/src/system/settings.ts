// Custom settings: getOrgDefaults, getInstance, getValues and getAll over the records of the run's org (cases settings/*).
import { CUSTOM_SETTING_CLASS, defineNativeClasses, findField, newSObject, ref, sobjectOf, string, type ApexObject, type NativeContext, type SObjectDescribe, type Slot, type Value } from '@napex/apex-model';
import { readOnlyMap } from '@napex/apex-values';
import { type StoredRecord, ORGANIZATION_ID, ownUserId, stringField, ownedBy, chain, checkSetupOwner, settingSlots, mergedSettings, settingNamed, settingRows } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';

const KEY = { name: 'CustomSettingObjects' };

function isHierarchy(d: SObjectDescribe): boolean {
  return findField(d, 'Name')?.nillable === true;
}

function typeOf(ctx: NativeContext, t: Value): SObjectDescribe {
  return ctx.sobject((t as { v: string }).v)!;
}

function fresh(d: SObjectDescribe, slots: Map<string, Slot> = new Map()): ApexObject {
  const obj = newSObject(d);
  for (const [k, slot] of slots) sobjectOf(obj)!.fields.set(k, slot);
  return obj;
}

function instance(ctx: NativeContext, d: SObjectDescribe, owners: string[], emptyOwner: string): Value {
  return ref(fresh(d, mergedSettings(orgRun(ctx), d, owners) ?? new Map([['setupownerid', { name: 'SetupOwnerId', value: string(emptyOwner) }]])));
}

function shared(ctx: NativeContext, d: SObjectDescribe, r: StoredRecord): ApexObject {
  const cache = ctx.runState(KEY, () => new Map<string, { sig: string; obj: ApexObject }>());
  const sig = [...r.fields.values()].map((f) => `${f.name}=${ctx.toString(f.value)}`).join('\u0000');
  const id = stringField(r, 'id')!;
  const hit = cache.get(id);
  if (hit && hit.sig === sig) return hit.obj;
  const obj = fresh(d, settingSlots(orgRun(ctx), r));
  cache.set(id, { sig, obj });
  return obj;
}

const arg = (v: Value | undefined): string | null => (v === null || v === undefined ? null : (v as { v: string }).v);

function byName(ctx: NativeContext, d: SObjectDescribe, name: string | null): Value {
  const rec = name === null ? undefined : settingNamed(orgRun(ctx), d, name);
  return rec ? ref(shared(ctx, d, rec)) : null;
}

export const settingsClasses = defineNativeClasses({
  name: 'apex-classes/settings',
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
              const rec = ownedBy(orgRun(ctx), d, ORGANIZATION_ID);
              return ref(fresh(d, rec ? settingSlots(orgRun(ctx), rec) : new Map()));
            },
          },
        ],
        getInstance: [
          {
            params: ['String'],
            returns: 'SObject',
            impl: (ctx: NativeContext, [t]: Value[]) => instance(ctx, typeOf(ctx, t!), chain(orgRun(ctx), ownUserId(orgRun(ctx))), ownUserId(orgRun(ctx))),
          },
          {
            params: ['String', 'Object'],
            returns: 'SObject',
            impl: (ctx: NativeContext, [t, key]: Value[]) => {
              const d = typeOf(ctx, t!);
              const k = arg(key);
              if (!isHierarchy(d)) return byName(ctx, d, k);
              if (k === null) return ref(fresh(d));
              return instance(ctx, d, chain(orgRun(ctx), k), k);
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
              checkSetupOwner(orgRun(ctx), k ?? '');
              const rec = ownedBy(orgRun(ctx), d, k!);
              return rec ? ref(fresh(d, settingSlots(orgRun(ctx), rec))) : null;
            },
          },
        ],
        getAll: [
          {
            params: ['String'],
            returns: 'Map<String,SObject>',
            impl: (ctx: NativeContext, [t]: Value[]) => {
              const d = typeOf(ctx, t!);
              const entries = settingRows(orgRun(ctx), d).map((rec): [Value, Value] => [string(stringField(rec, 'name') ?? ''), ref(shared(ctx, d, rec))]);
              return readOnlyMap(ctx, { name: 'String', args: [] }, { name: d.name, args: [] }, entries, true);
            },
          },
        ],
      },
    });
  },
});
