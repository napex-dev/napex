// The access view: the one module callers ask what the running user may do — held sets, object and field permissions, custom permissions, Apex classes, record visibility, record types and what a save is refused for (docs/explanation/design/access.md).

import { NotImplementedError, type ApexObject, type FieldDescribe, type SObjectDescribe } from '@napex/apex-model';
import { securityEnforced, systemByVersion, systemMode, type Caller } from './access-mode.ts';
import { canField, canObject, grantsEvent, permits, restrictionOf, type FieldOp, type ObjectOp, type Restriction } from './permissions/object-and-field-access.ts';
import { reachesClass } from './permissions/class-access.ts';
import { grantsCustomPermission } from './permissions/custom-permissions.ts';
import { heldBy, type Held } from './permissions/held-sets.ts';
import { withFileRefusals } from './permissions/file-refusals.ts';
import { fieldsAheadOf, saveCheckOf, type Refusal, type Saving, type Upserting } from './permissions/save-refusals.ts';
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

  private restrictionNow = (): Restriction | null => (this.restriction === undefined ? (this.restriction = restrictionOf(this.run, this.mine())) : this.restriction);

  private ownRecords(): Visibility | null {
    if (this.visibility !== undefined) return this.visibility;
    const { profile } = this.mine();
    return (this.visibility = profile && profile.name !== 'System Administrator' ? new Visibility(this.run, this.caller.loc, this.mine(), (d) => permits(this.run, this.caller.loc, this.restrictionNow(), d, 'read')) : null);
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

  inSystemMode(): boolean {
    return systemMode(this.run);
  }

  securityEnforced(): boolean {
    return securityEnforced(this.run);
  }

  canObject(d: SObjectDescribe, op: ObjectOp): boolean {
    return canObject(this.run, this.caller.loc, this.restrictionNow, d, op);
  }

  grantsEvent(d: SObjectDescribe, op: 'read' | 'create'): boolean {
    return grantsEvent(this.run, this.restrictionNow(), d, op);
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

  publishRefusal(location: string): Refusal | undefined {
    const mine = runningUserId(this.run);
    const toUser = location.startsWith('005');
    if (toUser && location.slice(0, 15) !== mine.slice(0, 15)) return { code: 'INVALID_ID_FIELD', message: 'You must specify a FirstPublishLocation where you have publish permission.', fields: ['FirstPublishLocationId'] };
    if (toUser || !this.ownRecords() || this.recordAccess(location).read) return undefined;
    if (!this.enforcedOnSave()) throw new NotImplementedError('a file published in system mode to a record the user may not read', this.caller.loc);
    return { code: 'INVALID_CROSS_REFERENCE_KEY', message: 'invalid cross reference id', fields: [] };
  }

  private saveChecking() {
    return { run: this.run, caller: this.caller, mine: this.mine, canObject: (d: SObjectDescribe, op: ObjectOp) => this.canObject(d, op), canField: (d: SObjectDescribe, f: FieldDescribe, op: 'read' | 'edit') => this.canField(d, f, op) };
  }

  saveCheck(saving: Saving): ReturnType<typeof saveCheckOf> {
    return saveCheckOf(this.saveChecking(), saving, this.enforcedOnSave(), saving.verb === 'insert' ? null : this.records());
  }

  fileCheck(rows: ApexObject[], verb: string, allOrNone: boolean, check: ((row: ApexObject) => Refusal | undefined) | undefined): ((row: ApexObject) => Refusal | undefined) | undefined {
    const saving = { run: this.run, loc: this.caller.loc, records: this.records(), userMode: this.enforcedOnSave() };
    return withFileRefusals(saving, rows, verb, allOrNone, check);
  }

  fieldsAhead(upsert: Upserting, allOrNone: boolean): { index: number; refusal: Refusal } | undefined {
    return fieldsAheadOf(this.saveChecking(), this.enforcedOnSave(), this.records(), upsert, allOrNone);
  }
}

export const accessView = (run: OrgRun, caller: Caller): AccessView => new AccessView(run, caller);
