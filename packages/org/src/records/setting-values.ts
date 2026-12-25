// The values a custom setting has for a setup owner: the user's, then the profile's, then the organization's (cases settings/*).

import { ApexException, Decimal, decimal, findField, type FieldDescribe, type SObjectDescribe, type Slot, type Value } from '@napex/apex-model';
import type { StoredRecord } from './store/held-store.ts';
import type { OrgRun } from './run/run-state.ts';
import { ORGANIZATION_ID } from './run/running-user.ts';
import { stringField } from './store/stored-row.ts';

function stored(run: OrgRun, d: SObjectDescribe, name: string, v: Value): Value {
  const type = findField(d, name)?.type;
  if (v === null || v.t !== 'Decimal' || !['double', 'currency', 'percent'].includes(type ?? '')) return v;
  return /^-?\d+$/.test(run.host.textOf(v)) ? decimal(Decimal.fromDouble(v.v.toNumber())) : v;
}

export function ownedBy(run: OrgRun, d: SObjectDescribe, owner: string): StoredRecord | undefined {
  return run.store.records.rowsOf(d).find((r) => stringField(r, 'setupownerid') === owner);
}

function invalidOwner(id: string): ApexException {
  return new ApexException('System.InvalidParameterValueException', `Invalid SetupOwner for Custom Settings: ${id}`);
}

export function chain(run: OrgRun, id: string): string[] {
  const prefix = id.slice(0, 3).toLowerCase();
  if (prefix === '005') {
    const user = run.store.records.get(id);
    const profile = user && stringField(user, 'profileid');
    return profile ? [id, profile, ORGANIZATION_ID] : [id, ORGANIZATION_ID];
  }
  if (prefix === '00e') return [id, ORGANIZATION_ID];
  if (prefix === '00d') return [id];
  throw invalidOwner(id);
}

export const checkSetupOwner = (run: OrgRun, id: string): void => void chain(run, id);

export function hierarchySettingValue(run: OrgRun, d: SObjectDescribe, f: FieldDescribe, userId: string): Value {
  for (const owner of chain(run, userId)) {
    const value = ownedBy(run, d, owner)?.fields.get(f.name.toLowerCase())?.value ?? null;
    if (value !== null) return stored(run, d, f.name, value);
  }
  return f.type === 'boolean' ? { t: 'Boolean', v: false } : null;
}

export function settingSlots(run: OrgRun, r: StoredRecord): Map<string, Slot> {
  return new Map([...r.fields].map(([k, f]) => [k, { name: f.name, value: stored(run, r.describe, f.name, f.value) }]));
}

export function mergedSettings(run: OrgRun, d: SObjectDescribe, owners: readonly string[]): Map<string, Slot> | undefined {
  const [first, ...rest] = owners.map((o) => ownedBy(run, d, o)).filter((r): r is StoredRecord => r !== undefined);
  if (!first) return undefined;
  const slots = settingSlots(run, first);
  for (const next of rest) {
    for (const [k, slot] of settingSlots(run, next)) {
      if (k !== 'id' && k !== 'setupownerid' && slot.value !== null && (slots.get(k)?.value ?? null) === null) slots.set(k, slot);
    }
  }
  return slots;
}

export const settingRows = (run: OrgRun, d: SObjectDescribe): readonly StoredRecord[] => [...run.store.records.rowsOf(d)];

export const settingNamed = (run: OrgRun, d: SObjectDescribe, name: string): StoredRecord | undefined => settingRows(run, d).find((r) => stringField(r, 'name') === name);
