// The access view: the one module callers ask what the running user may do — held sets, object and field permissions, custom permissions, Apex classes, record visibility, record types and what a save is refused for (docs/explanation/design/access.md).

import type { ApexObject, FieldDescribe, SObjectDescribe } from '@napex/apex-model';
import { securityEnforced, systemByVersion, systemMode, type Caller } from './access-mode.ts';
import { canField, canObject, permits, restrictionOf, type FieldOp, type ObjectOp, type Restriction } from './permissions/object-and-field-access.ts';
import { reachesClass } from './permissions/class-access.ts';
import { grantsCustomPermission } from './permissions/custom-permissions.ts';
import { heldBy, type Held } from './permissions/held-sets.ts';
import { saveCheckOf, type Refusal, type SaveVerb } from './permissions/save-refusals.ts';
import { Visibility, type RecordGrants } from './sharing/sharing.ts';
import { recordTypesFor } from './permissions/user-record-types.ts';
import { atMark, RUNNING_USER_ID, runningUserId, stringField, type OrgRun, type StoredRecord } from '../records/index.ts';

const namesOf = (sets: readonly StoredRecord[]): string[] => sets.map((s) => stringField(s, 'Name') ?? '');

export class AccessView {
  private held?: Held;
  private restriction?: Restriction | null;
  private visibility?: Visibility | null;
  private readonly run: OrgRun;
  private readonly caller: Caller;

  constructor(run: OrgRun, caller: Caller) {
    this.run = run;
    this.caller = caller;
  }

  private mine = (): Held => (this.held ??= heldBy(this.run, runningUserId(this.run)));

  private restrictionNow = (): Restriction | null => (this.restriction === undefined ? (this.restriction = restrictionOf(this.run, this.caller.loc, this.mine())) : this.restriction);

  private ownRecords(): Visibility | null {
    if (this.visibility !== undefined) return this.visibility;
    const { profile } = this.mine();
    return (this.visibility = profile && profile.name !== 'System Administrator' ? new Visibility(this.run, this.caller.loc, this.mine()) : null);
  }

  private records(): Visibility | null {
    if (this.caller.classSharing() === 'without' && (systemMode(this.run) || systemByVersion(this.run, this.caller))) return null;
    return this.ownRecords();
  }

  restricted(): boolean {
    return !systemMode(this.run) && this.restrictionNow() !== null;
  }

  enforcedOnSave(): boolean {
    return !systemByVersion(this.run, this.caller) && this.restricted();
  }

  defaultsToSystem(): boolean {
    return !systemMode(this.run) && !securityEnforced(this.run) && systemByVersion(this.run, this.caller);
  }

  securityEnforced(): boolean {
    return securityEnforced(this.run);
  }

  canObject(d: SObjectDescribe, op: ObjectOp): boolean {
    return canObject(this.run, this.caller.loc, this.restrictionNow, d, op);
  }

  canField(d: SObjectDescribe, f: FieldDescribe, op: FieldOp, explicit = false): boolean {
    return canField(this.run, this.caller.loc, this.restrictionNow, d, f, op, explicit);
  }

  writable(d: SObjectDescribe, f: FieldDescribe, verb: 'create' | 'update'): boolean {
    return !!(verb === 'create' ? f.createable : f.updateable) && this.canField(d, f, 'edit', true);
  }

  hasCustomPermission(name: string): boolean {
    return grantsCustomPermission(this.run, this.mine(), name);
  }

  reachesClass(className: string): boolean | undefined {
    return reachesClass(this.run, this.mine(), className);
  }

  profile(): { name: string; unknown: boolean } | undefined {
    const { profile } = this.mine();
    return profile ? { name: profile.name, unknown: profile.name !== 'System Administrator' && this.restrictionNow() === null } : undefined;
  }

  permissionSets(): readonly StoredRecord[] {
    return this.mine().rows;
  }

  recordTypes(d: SObjectDescribe): SObjectDescribe {
    return recordTypesFor(d, () => this.mine().profile?.name, () => this.recordTypeSets(d.recordTypeAccess?.configured ?? []), this.caller.loc);
  }

  private recordTypeSets(configured: readonly string[]): readonly string[] {
    if (runningUserId(this.run) !== RUNNING_USER_ID) return namesOf(this.mine().rows);
    const { atStart } = this.run;
    atStart.permissionSets ??= atMark(this.run.store, this.run.store.started, () => namesOf(heldBy(this.run, RUNNING_USER_ID).rows));
    return [...configured, ...atStart.permissionSets];
  }

  readable(d: SObjectDescribe, rows: StoredRecord[]): StoredRecord[] {
    return this.records()?.readable(d, rows) ?? rows;
  }

  recordAccess(recordId: string): RecordGrants {
    const sees = this.ownRecords();
    if (!sees) {
      const prefix = recordId.slice(0, 3);
      return { read: true, edit: true, delete: prefix !== '005' && prefix !== '00e', transfer: prefix !== '005', all: true };
    }
    return sees.grants(recordId, (d, op) => permits(this.run, this.caller.loc, this.restrictionNow(), d, op));
  }

  saveCheck(verb: SaveVerb): ((row: ApexObject) => Refusal | undefined) | undefined {
    const checking = { run: this.run, caller: this.caller, mine: this.mine, canObject: (d: SObjectDescribe, op: ObjectOp) => this.canObject(d, op), canField: (d: SObjectDescribe, f: FieldDescribe, op: 'edit') => this.canField(d, f, op) };
    return saveCheckOf(checking, verb, this.enforcedOnSave(), verb === 'insert' ? null : this.records());
  }
}

export const accessView = (run: OrgRun, caller: Caller): AccessView => new AccessView(run, caller);
