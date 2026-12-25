// Platform layer, family Standard share: the share rows of a standard object whose default access a project makes Private or Read (Account, Contact, Opportunity, Case, Lead), added to the plan the object already has, the implicit parent rows of an Account, and the share tables themselves (docs/explanation/design/saves.md, docs/explanation/design/access.md).
//
// | Behaviour                                                                                                                  | Phase        | Org setting | Case                | Documentation |
// | -------------------------------------------------------------------------------------------------------------------------- | ------------ | ----------- | ------------------- | ------------- |
// | A new record of such an object gets a share row for its owner: All, RowCause Owner (an Account's also Opportunity None, Case None, Contact Edit); Private and Read alike | after write | none | tests/Tst_StdShareRows, tests/Tst_StdShareRead | none |
// | A record that changes owner moves its owner row to the new owner and drops its Manual rows                                  | after write  | none        | tests/Tst_StdShareRows, tests/Tst_StdShareRead | none |
// | Deleting the record deletes its share rows, undeleting it brings them back (the parent field cascades)                      | standard plan | none       | tests/Tst_StdShareRows, tests/Tst_StdShareRead | none |
// | A Manual AccountShare of Read or Edit gets ContactAccessLevel of the same level; All is refused (INVALID_ACCESS_LEVEL)       | before write, after customValidation | none | tests/Tst_StdShareRows, tests/Tst_StdImplicit | none |
// | A second Manual row for the same record and user takes over the first; a Manual row for the record's owner is refused     | before write, after customValidation | none | tests/Tst_StdShareRepeat | none |
// | A Manual share of a Lead, Case or Opportunity at the level of its Read default is refused (FIELD_INTEGRITY_EXCEPTION, trivial share level); All is INVALID_ACCESS_LEVEL | after customValidation | none | tests/Tst_StdShareRead | none |
// | An Opportunity, Case or Contact of a Private Account gives its owner, when not the Account's owner, an ImplicitParent row of the Account: Read, None, None, None; the row goes when the owner has no more such children | after write | none | tests/Tst_StdImplicit | none |
//
// Contact with its default access ControlledByParent has no rows (tests/Tst_StdShareRows). Case and Opportunity cannot be Read while Account is Private (the org refuses the deploy), so Read is recorded on Lead only.
// A row of another cause on an owner change is a Gap.

import type { SaveHost } from '../save-host.ts';
import { NotImplementedError, findField, sobjectOf, string, type SObjectDescribe, sameId } from '@napex/apex-model';
import { putField, stringField as text, type StoredFields } from '../../records/index.ts';
import type { PlatformFamily, SavePlan } from '../order-of-execution/save-plan.ts';
import { STANDARD } from '../order-of-execution/save-plan.ts';
import { prepareShare } from './share.ts';
import { failRow } from '../order-of-execution/refusal.ts';
import { liveRows, type Attempt, type Phase, type TriggerOp } from '../order-of-execution/types.ts';

const PROBE = 'tests/Tst_StdShareRows.cls';
const OBJECTS = new Set(['Account', 'Contact', 'Opportunity', 'Case', 'Lead']);

export const sharedStandard = (d: SObjectDescribe): boolean => !d.custom && OBJECTS.has(d.name) && (d.sharingModel === 'Private' || d.sharingModel === 'Read');

function tableOf(at: Attempt): { share: SObjectDescribe; parent: string; level: string } {
  const share = at.host.sobject(`${at.describe.name}Share`);
  if (!share) throw new NotImplementedError(`the share rows of ${at.describe.name}, whose schema has no ${at.describe.name}Share`, at.host.loc, 'project-data');
  return { share, parent: `${at.describe.name}Id`, level: `${at.describe.name}AccessLevel` };
}

const OWNER_EXTRAS: Record<string, Record<string, string>> = {
  Account: { OpportunityAccessLevel: 'None', CaseAccessLevel: 'None', ContactAccessLevel: 'Edit' },
};

const addOwnerShare: Phase = (at) => {
  const { share, parent, level } = tableOf(at);
  for (const row of liveRows(at)) {
    if (row.kind !== 'insert' || !row.savedAs) continue;
    const fields: StoredFields = new Map();
    putField(fields, share, parent, string(row.savedAs));
    putField(fields, share, 'UserOrGroupId', string(text(at.store.records.get(row.savedAs)!.fields, 'OwnerId') ?? ''));
    putField(fields, share, level, string('All'));
    putField(fields, share, 'RowCause', string('Owner'));
    for (const [name, value] of Object.entries(OWNER_EXTRAS[at.describe.name] ?? {})) putField(fields, share, name, string(value));
    at.store.records.insert(share, fields, { id: at.store.records.mint(share.keyPrefix!), now: at.now });
  }
};

const moveOwnerShare: Phase = (at) => {
  const { share, parent } = tableOf(at);
  for (const row of liveRows(at)) {
    if (row.kind !== 'update' || !row.savedAs || !row.prior) continue;
    const owner = text(at.store.records.get(row.savedAs)!.fields, 'OwnerId');
    if (owner === text(row.prior.fields, 'OwnerId')) continue;
    for (const held of at.store.records.rowsOf(share).filter((r) => text(r.fields, parent) === row.savedAs)) {
      const cause = text(held.fields, 'RowCause');
      if (cause === 'Owner') at.store.records.update(held.id, (fields) => putField(fields, share, 'UserOrGroupId', string(owner ?? '')), { now: at.now });
      else if (cause === 'Manual') at.store.records.delete(held.id);
      else if (cause !== 'ImplicitParent') throw new NotImplementedError(`an owner change of ${at.describe.name} with a share row of the cause ${cause}`, at.host.loc);
    }
    if (at.describe.name === 'Account') syncImplicitParents(at, row.savedAs);
  }
};

export function withOwnerShare(plan: SavePlan, kind: TriggerOp): SavePlan {
  if (kind === 'insert') return plan.after('write', addOwnerShare, { touches: ['OwnerId'] });
  if (kind === 'update') return plan.after('write', moveOwnerShare, { touches: ['OwnerId'] });
  return plan;
}

const CHILDREN = ['Opportunity', 'Case', 'Contact'];

export const impliesParent = (host: SaveHost, d: SObjectDescribe): boolean => !d.custom && CHILDREN.includes(d.name) && host.sobject('Account')?.sharingModel === 'Private';

function syncImplicitParents(at: Attempt, account: string): void {
  const share = at.host.sobject('AccountShare');
  const held = at.store.records.get(account);
  if (!share || !held) return;
  const owner = text(held.fields, 'OwnerId');
  const owners = new Set<string>();
  for (const child of CHILDREN) {
    const d = at.host.sobject(child);
    if (d) for (const r of at.store.records.rowsOf(d)) if (text(r.fields, 'AccountId') === account) owners.add(text(r.fields, 'OwnerId') ?? '');
  }
  owners.delete(owner ?? '');
  owners.delete('');
  const rows = at.store.records.rowsOf(share).filter((r) => text(r.fields, 'AccountId') === account && text(r.fields, 'RowCause') === 'ImplicitParent');
  for (const r of rows) if (!owners.delete(text(r.fields, 'UserOrGroupId') ?? '')) at.store.records.delete(r.id);
  for (const who of owners) {
    const fields: StoredFields = new Map();
    putField(fields, share, 'AccountId', string(account));
    putField(fields, share, 'UserOrGroupId', string(who));
    putField(fields, share, 'RowCause', string('ImplicitParent'));
    for (const [name, value] of Object.entries({ AccountAccessLevel: 'Read', OpportunityAccessLevel: 'None', CaseAccessLevel: 'None', ContactAccessLevel: 'None' })) putField(fields, share, name, string(value));
    at.store.records.insert(share, fields, { id: at.store.records.mint(share.keyPrefix!), now: at.now });
  }
}

const implicitParents: Phase = (at) => {
  const accounts = new Set<string>();
  for (const row of liveRows(at)) {
    const before = row.prior ? text(row.prior.fields, 'AccountId') : null;
    const now = row.savedAs ? text(at.store.records.get(row.savedAs)?.fields ?? new Map(), 'AccountId') : null;
    for (const a of [before, now]) if (a) accounts.add(a);
  }
  for (const a of accounts) syncImplicitParents(at, a);
};

export const withImplicitParents = (plan: SavePlan): SavePlan => plan.after('write', implicitParents, { touches: ['AccountId', 'OwnerId'] });

const fillContactLevel: Phase = (at) => {
  for (const row of liveRows(at)) {
    const fields = sobjectOf(row.incoming!)!.fields;
    const manual = (text(fields, 'RowCause') ?? 'Manual') === 'Manual';
    const level = text(fields, 'AccountAccessLevel');
    if (manual && (level === 'Read' || level === 'Edit')) putField(fields,at.describe, 'ContactAccessLevel', string(level));
  }
};

const refuseManualShare: Phase = (at) => {
  const objectName = at.describe.name.slice(0, -'Share'.length);
  const parentModel = at.host.sobject(objectName)?.sharingModel;
  for (const row of liveRows(at)) {
    const fields = sobjectOf(row.incoming!)!.fields;
    if ((text(fields, 'RowCause') ?? 'Manual') !== 'Manual') continue;
    const level = `${objectName}AccessLevel`;
    const parent = text(fields, `${objectName}Id`);
    const owner = parent === null ? null : text(at.store.records.get(parent)?.fields ?? new Map(), 'OwnerId');
    if (objectName === 'Account' && text(fields, level) === 'None') failRow(at, row, [{ code: 'INVALID_OR_NULL_FOR_RESTRICTED_PICKLIST', message: `${findField(at.describe, level)!.label}: bad value for restricted picklist field: None`, fields: [level] }]);
    else if (text(fields, level) === 'All') failRow(at, row, [{ code: 'INVALID_ACCESS_LEVEL', message: '', fields: [] }]);
    else if (parentModel === 'Read' && text(fields, level) === 'Read') failRow(at, row, [{ code: 'FIELD_INTEGRITY_EXCEPTION', message: `field integrity exception: ${level} (trivial share level Read, for organization with default level Read)`, fields: [level] }]);
    else if (owner !== null && sameId(owner, text(fields, 'UserOrGroupId') ?? '')) failRow(at, row, [{ code: 'INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY', message: 'insufficient access rights on cross-reference id', fields: [] }]);
  }
};

const PLAIN = { plain: 'tests/Tst_Sharing' };
const manualShares = (touches: string[]) => ({ insert: STANDARD.after('customValidation', refuseManualShare, { touches }).before('write', prepareShare, { touches }).pinnedBy(PROBE), update: PLAIN, delete: PLAIN, undelete: PLAIN });

export const standardShare: PlatformFamily = {
  family: 'standard share tables',
  objects: [
    {
      object: 'AccountShare',
      plans: {
        insert: STANDARD.before('write', fillContactLevel, { touches: ['AccountAccessLevel', 'ContactAccessLevel', 'RowCause'] }).after('customValidation', refuseManualShare, { touches: ['AccountAccessLevel', 'RowCause'] }).before('write', prepareShare, { touches: ['RowCause', 'AccountAccessLevel'] }).pinnedBy(PROBE),
        update: PLAIN,
        delete: PLAIN,
        undelete: PLAIN,
      },
    },
    { object: 'LeadShare', plans: manualShares(['LeadAccessLevel', 'RowCause']) },
    { object: 'CaseShare', plans: manualShares(['CaseAccessLevel', 'RowCause']) },
    { object: 'OpportunityShare', plans: manualShares(['OpportunityAccessLevel', 'RowCause']) },
  ],
};
