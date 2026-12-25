// An object's record types as the running user has them: available, default and Master, from what the profile and permission sets make visible (cases tests/Tst_SwitchedUserRecordType, tests/Tst_GrantedRecordType, dml/908).

import { NotImplementedError, type RecordType, type SObjectDescribe, type SourceLoc } from '@napex/apex-model';

const ADMINISTRATOR = 'System Administrator';
const NOTHING_ASSIGNED = /^(Minimum Access.*|Standard( Platform)? User)$/i;

const MADE = new WeakMap<SObjectDescribe, Map<string, SObjectDescribe>>();

interface Marks {
  chosen: string | null | undefined;
  unassigned: readonly string[];
  unstated: readonly string[];
}

const nameOf = (r: RecordType): string => r.developerName.toLowerCase();

function marked(d: SObjectDescribe, { chosen, unassigned, unstated }: Marks): SObjectDescribe {
  const key = JSON.stringify([chosen, unassigned, unstated]);
  let made = MADE.get(d);
  if (!made) MADE.set(d, (made = new Map()));
  let out = made.get(key);
  if (!out) {
    const own = d.recordTypes!.filter((r) => !r.master).map((r): RecordType => {
      const { default: was, ...rest } = r;
      const name = nameOf(r);
      const isDefault = chosen === undefined ? was : name === chosen;
      return { ...rest, ...(isDefault && { default: true as const }), ...(unassigned.includes(name) && { unassigned: true as const }), ...(unstated.includes(name) && { unstated: true as const }) };
    });
    const masterDefault = !own.some((r) => r.active && r.default);
    const recordTypes = d.recordTypes!.map((r): RecordType => {
      if (!r.master) return own.shift()!;
      const { default: _was, ...rest } = r;
      return masterDefault ? { ...rest, default: true } : rest;
    });
    made.set(key, (out = { ...d, recordTypes }));
  }
  return out;
}

export function recordTypesFor(d: SObjectDescribe, profileName: () => string | undefined, setNames: () => readonly string[], loc: SourceLoc): SObjectDescribe {
  if (!d.recordTypes) return d;
  const own = d.recordTypes.filter((r) => !r.master).map(nameOf);
  const access = d.recordTypeAccess;
  const marks: Marks = { chosen: undefined, unassigned: [], unstated: [] };
  if (!access || !d.recordTypes.some((r) => !r.master && r.active)) return marked(d, marks);
  const profile = profileName() ?? ADMINISTRATOR;
  const administrator = profile === ADMINISTRATOR;
  const stated = access.profiles[profile];
  if (!stated && !administrator && !NOTHING_ASSIGNED.test(profile)) throw new NotImplementedError(`the record types of ${d.name} for a user of the ${profile} profile, which the source does not hold`, loc);
  if (administrator && !stated) return marked(d, { ...marks, unstated: access.source });
  const granted = new Set([...(stated?.visible ?? []), ...setNames().flatMap((name) => access.permissionSets[name.toLowerCase()] ?? [])]);
  const unassigned = (administrator ? access.source : own).filter((name) => !granted.has(name));
  const chosen = administrator ? stated!.default : (stated?.default ?? null);
  return marked(d, { ...marks, chosen, unassigned });
}
