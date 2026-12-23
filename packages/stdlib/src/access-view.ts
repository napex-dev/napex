// The access view: the one module callers ask what the running user may do — held sets, object and field permissions, custom permissions, Apex classes and record visibility (docs/explanation/design/access.md).

import type { FieldDescribe, NativeContext, SObjectDescribe } from '@napex/plugin-api';
import { systemByVersion, systemMode } from './access-mode.ts';
import { canField, canObject, permits, restrictionOf, type FieldOp, type ObjectOp, type Restriction } from './access.ts';
import { reachesClass } from './class-access.ts';
import { grantsCustomPermission } from './custom-permissions.ts';
import { heldBy, type Held } from './held-sets.ts';
import type { StoredRecord } from './org-store.ts';
import { Visibility, type RecordAccess } from './sharing.ts';
import { runningUserId } from './userinfo.ts';

export type { ObjectOp, RecordAccess };

export interface AccessView {
  /** Whether the call's object and field permissions are checked at all, so a caller can skip its checks. */
  restricted(): boolean;
  canObject(d: SObjectDescribe, op: ObjectOp): boolean;
  /** `explicit`: the caller asks for the user's own access (describe, stripInaccessible), which holds an administrator to custom field permissions too. */
  canField(d: SObjectDescribe, f: FieldDescribe, op: FieldOp, explicit?: boolean): boolean;
  hasCustomPermission(name: string): boolean;
  /** Whether the user may call the class from outside Apex; undefined when the run cannot know. */
  reachesClass(className: string): boolean | undefined;
  /** The name of the user's profile, and whether the run knows nothing it grants, so that no object or field permission is checked. */
  profile(): { name: string; unknown: boolean } | undefined;
  /**
   * The record access the call is held to, or null when it is checked for none: a System Administrator, and system mode from a class that is
   * `without sharing`. A restricted user's plain query and save is checked as in user mode, in a class of any sharing (case tests/Tst_Sharing).
   */
  records(): RecordAccess | null;
  /** The running user's record access whatever the call's mode or class says (what the platform tells of the user's own access, UserRecordAccess); null for an administrator. */
  ownRecords(): RecordAccess | null;
  /** Whether the running user's profile and sets give `op` on the object whatever the call's mode says, for the same. */
  ownPermits(d: SObjectDescribe, op: ObjectOp): boolean;
  /** The rows the call may read, in order. */
  readable(d: SObjectDescribe, rows: StoredRecord[]): StoredRecord[];
}

/**
 * A view of the running user as the rows are now. It reads them once, when first asked, so ask for one per operation and keep it no
 * longer: DML or `runAs` in between needs a new view. The mode and the class's sharing are read at each question.
 */
export function accessView(ctx: NativeContext): AccessView {
  let held: Held | undefined;
  let restriction: Restriction | null | undefined;
  let visibility: Visibility | null | undefined;
  const mine = (): Held => (held ??= heldBy(ctx, runningUserId(ctx)));
  const restrictionNow = (): Restriction | null => (restriction === undefined ? (restriction = restrictionOf(ctx, mine())) : restriction);
  const ownRecords = (): Visibility | null => {
    if (visibility !== undefined) return visibility;
    const { profile } = mine();
    return (visibility = profile && profile.name !== 'System Administrator' ? new Visibility(ctx, mine()) : null);
  };
  const records = (): Visibility | null => (ctx.classSharing() === 'without' && (systemMode(ctx) || systemByVersion(ctx)) ? null : ownRecords());
  return {
    restricted: () => !systemMode(ctx) && restrictionNow() !== null,
    canObject: (d, op) => canObject(ctx, restrictionNow, d, op),
    canField: (d, f, op, explicit = false) => canField(ctx, restrictionNow, d, f, op, explicit),
    hasCustomPermission: (name) => grantsCustomPermission(ctx, mine(), name),
    reachesClass: (className) => reachesClass(ctx, mine(), className),
    profile: () => {
      const { profile } = mine();
      return profile ? { name: profile.name, unknown: profile.name !== 'System Administrator' && restrictionNow() === null } : undefined;
    },
    records,
    ownRecords,
    ownPermits: (d, op) => permits(ctx, restrictionNow(), d, op),
    readable: (d, rows) => records()?.readable(d, rows) ?? rows,
  };
}
