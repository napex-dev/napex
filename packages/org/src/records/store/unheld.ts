// A value Napex does not hold (a seeded location, the business hours the org gives a new Case, one no recording gives): the mark it is stored as, and the Gap a read of it raises.

import { ref, type SObjectDescribe, type Value } from '@napex/apex-model';

export const UNHELD: Value = ref({ type: { name: 'Unheld', args: [] }, fields: new Map() });

export const unrecorded = (gap: string): Value => ref({ type: { name: 'Unheld', args: [] }, fields: new Map(), native: gap });

const ORG_FILLED: Readonly<Record<string, string>> = { 'Case.BusinessHoursId': 'the BusinessHoursId the org fills on a new Case' };

const unheldGap = (object: string, field: string): string => ORG_FILLED[`${object}.${field}`] ?? `the seeded value of ${object}.${field}`;

const MAY_HOLD = new WeakMap<SObjectDescribe, { key: string; name: string }[]>();
const TYPES = new Set(['address', 'location', 'base64', 'time', 'date', 'datetime']);
const HISTORY_COLUMNS = new Set(['field', 'datatype', 'oldvalue', 'newvalue']);

export function gapOfHeld(object: string, field: string, value: Value | undefined): string | undefined {
  if (value?.t !== 'Ref' || value.v.type.name !== 'Unheld') return undefined;
  return (value.v.native as string | undefined) ?? unheldGap(object, field);
}

export function unheldFields(d: SObjectDescribe, fields: ReadonlyMap<string, unknown>): [string, string][] {
  let may = MAY_HOLD.get(d);
  if (!may) {
    const history = d.name.endsWith('History');
    MAY_HOLD.set(d, (may = d.fields.filter((f) => TYPES.has(f.type) || `${d.name}.${f.name}` in ORG_FILLED || (history && HISTORY_COLUMNS.has(f.name.toLowerCase()))).map((f) => ({ key: f.name.toLowerCase(), name: f.name }))));
  }
  return may.flatMap((f): [string, string][] => {
    const gap = gapOfHeld(d.name, f.name, (fields.get(f.key) as { value: Value } | undefined)?.value);
    return gap ? [[f.key, gap]] : [];
  });
}
