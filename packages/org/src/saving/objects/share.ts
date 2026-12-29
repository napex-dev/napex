// Platform layer, family Share: the `__Share` object of a custom object that is not Public Read/Write both inside and outside, and the owner row the platform adds for each record of one (docs/explanation/design/saves.md, docs/explanation/design/access.md).
//
// | Behaviour                                                                                     | Phase                    | Org setting | Case     | Documentation |
// | --------------------------------------------------------------------------------------------- | ------------------------ | ----------- | -------- | ------------- |
// | A record of a private custom object gets a share row for its owner: All, RowCause Owner       | after write              | none        | dml/146  | none          |
// | A custom share object describes no key prefix; its rows' Ids start with 02c                   | before write             | none        | dml/146, tests/Tst_ShareRepeat | none |
// | RowCause is Manual unless the row says otherwise                                              | before write             | none        | dml/146  | none          |
// | AccessLevel All is refused: INVALID_ACCESS_LEVEL, with no text                                | after customValidation   | none        | dml/146  | none          |
// | A Manual row for the record's own owner is refused: INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY; one with an Apex sharing reason is kept | after customValidation | none | dml/146, dml/333 | none |
// | A Manual row at a level the object's default already gives is refused, on insert and update, before the owner check: FIELD_INTEGRITY_EXCEPTION, trivial share level. A user inside has the internal default; a group is held against the external one too | after customValidation | none | tests/Tst_TrivialShares, dml/358 | none |
// | A second row for the same record, user or group and RowCause is no new row: the first takes its values, the later level even when lower, also within one statement | before write | none | dml/146, tests/Tst_ShareRepeat, tests/Tst_StdShareRepeat | none |
//
// | A record of a read only custom object gets the same owner row                                 | after write              | none        | tests/Tst_ShareRows | none |
// | A record that changes owner moves its owner row to the new owner, drops its Manual rows and keeps those of an Apex sharing reason | after write | none | tests/Tst_Sharing, tests/Tst_ShareRows | none |
// | A record of an object that is Public Read/Write inside only gets no owner row; a change of its owner still drops its Manual rows and keeps those of an Apex sharing reason | after write | none | tests/Tst_ReadWriteShareRows | none |
// | Deleting the record deletes its share rows, undeleting it brings them back (the Parent field cascades, as a master-detail does) | standard plan | none | tests/Tst_ShareRows | none |
//
// The standard objects of the conformance org have public default access and never get an owner row (tests/Tst_ShareRows: Account, Opportunity, Case, Lead). The share rows of another
// standard object whose default access a project makes Private or Read are a Gap. Delete of a share row is the standard plan (tests/Tst_Sharing saves them).

import { NotImplementedError, findField, sobjectOf, string, type SObjectDescribe, sameId } from '@napex/apex-model';
import { putField, stringField as text, type StoredFields } from '../../records/index.ts';
import { failRow } from '../order-of-execution/refusal.ts';
import { STANDARD, type PlatformFamily } from '../order-of-execution/save-plan.ts';
import { liveRows, type Attempt, type AttemptRow, type Phase } from '../order-of-execution/types.ts';

const PROBE = 'dml/146-share-object-of-private-custom-object.apex';
const PLAIN = { plain: 'tests/Tst_Sharing' };

const SHARE_ID_PREFIX = '02c';
const LEVELS = ['Read', 'Edit', 'All'];

const isShareTable = (d: SObjectDescribe): boolean => !!d.custom && /__share$/i.test(d.name) && !!findField(d, 'ParentId') && !!findField(d, 'AccessLevel');
const isSharedCustom = (d: SObjectDescribe): boolean => !!d.custom && /__c$/i.test(d.name) && !d.customSetting && (d.sharingModel === 'Private' || d.sharingModel === 'Read');

const isSharedOutsideOnly = (d: SObjectDescribe): boolean => !!d.custom && /__c$/i.test(d.name) && !d.customSetting && d.sharingModel === 'ReadWrite' && d.externalSharingModel !== 'ReadWrite';

const SHARED_ELSEWHERE = new Set(['Account', 'Contact', 'Opportunity', 'Case', 'Lead']);
const isOtherSharedStandard = (d: SObjectDescribe): boolean => !d.custom && !SHARED_ELSEWHERE.has(d.name) && (d.sharingModel === 'Private' || d.sharingModel === 'Read') && !!findField(d, 'OwnerId');

export const refuseOtherStandard: Phase = (at) => {
  if (!isOtherSharedStandard(at.describe) || !at.host.sobject(`${at.describe.name}Share`)) return;
  throw new NotImplementedError(`the owner share row of ${at.describe.name}, a standard object with a default access of ${at.describe.sharingModel}`, at.host.loc);
};

const same = (a: string | null, b: string | null): boolean => a !== null && b !== null && sameId(a, b);
const fieldsOf = (row: AttemptRow): StoredFields => sobjectOf(row.incoming!)!.fields;

const DEFAULT_LEVELS: Record<string, string> = { Read: 'Read', ReadWrite: 'Edit' };

const gives = (model: string, level: string): boolean => LEVELS.indexOf(level) <= LEVELS.indexOf(DEFAULT_LEVELS[model] ?? '');

function trivialDefault(at: Attempt, fields: StoredFields): string | undefined {
  const shared = at.host.sobject(at.describe.name.replace(/__share$/i, '__c'));
  const level = text(fields, 'AccessLevel');
  const who = text(fields, 'UserOrGroupId');
  if (!shared || level === null || who === null) return undefined;
  const internal = shared.sharingModel ?? 'ReadWrite';
  if (!gives(internal, level)) return undefined;
  const external = shared.externalSharingModel ?? 'Private';
  if (who.startsWith('005')) {
    const type = text(at.store.records.get(who)?.fields ?? new Map(), 'UserType') ?? 'Standard';
    if (type !== 'Standard') throw new NotImplementedError(`a share row of ${shared.name} for a user of the type ${type}, at a level the internal default gives`, at.host.loc);
  } else {
    if (!gives(external, level)) return undefined;
    if (external !== internal) throw new NotImplementedError(`a share row of ${shared.name} for a group, at a level its different internal and external defaults both give`, at.host.loc);
  }
  const cause = text(fields, 'RowCause') ?? 'Manual';
  if (cause !== 'Manual') throw new NotImplementedError(`a share row of ${shared.name} with the cause ${cause}, at a level the default gives`, at.host.loc);
  return DEFAULT_LEVELS[internal];
}

function refuseTrivial(at: Attempt, row: AttemptRow): boolean {
  const fields = fieldsOf(row);
  const given = trivialDefault(at, fields);
  if (given === undefined) return false;
  failRow(at, row, [{ code: 'FIELD_INTEGRITY_EXCEPTION', message: `field integrity exception: AccessLevel (trivial share level ${text(fields, 'AccessLevel')}, for organization with default level ${given})`, fields: ['AccessLevel'] }]);
  return true;
}

const refuseTrivialUpdate: Phase = (at) => {
  for (const row of liveRows(at)) refuseTrivial(at, row);
};

const refuseShare: Phase = (at) => {
  for (const row of liveRows(at)) {
    const fields = fieldsOf(row);
    if (text(fields, 'AccessLevel') === 'All') {
      failRow(at, row, [{ code: 'INVALID_ACCESS_LEVEL', message: '', fields: [] }]);
      continue;
    }
    if (refuseTrivial(at, row)) continue;
    const parent = text(fields, 'ParentId');
    const owner = parent === null ? null : text(at.store.records.get(parent)?.fields ?? new Map(), 'OwnerId');
    const manual = (text(fields, 'RowCause') ?? 'Manual') === 'Manual';
    if (manual && same(text(fields, 'UserOrGroupId'), owner)) failRow(at, row, [{ code: 'INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY', message: 'insufficient access rights on cross-reference id', fields: [] }]);
  }
};

const keyOf = (at: Attempt, fields: StoredFields): string => {
  const parent = at.describe.custom ? 'ParentId' : `${at.describe.name.slice(0, -'Share'.length)}Id`;
  return [text(fields, parent), text(fields, 'UserOrGroupId')?.slice(0, 15), text(fields, 'RowCause')].join('|');
};

export const prepareShare: Phase = (at) => {
  const stored = new Map(at.store.records.rowsOf(at.describe).map((r) => [keyOf(at, r.fields), r.id]));
  for (const row of liveRows(at)) {
    if (row.kind !== 'insert') continue;
    const fields = fieldsOf(row);
    if (!text(fields, 'RowCause')) putField(fields, at.describe, 'RowCause', string('Manual'));
    const key = keyOf(at, fields);
    const held = stored.get(key);
    if (held === undefined) {
      row.reserved ??= at.store.records.mint(at.describe.keyPrefix ?? SHARE_ID_PREFIX);
      stored.set(key, row.reserved);
      continue;
    }
    row.kind = 'update';
    row.id = held;
    row.prior = at.store.records.get(held);
  }
};

const addOwnerShare: Phase = (at) => {
  const share = at.host.sobject(`${at.describe.name.slice(0, -'__c'.length)}__Share`);
  if (!share) throw new NotImplementedError(`the owner share row of ${at.describe.name}, whose schema has no __Share object`, at.host.loc, 'project-data');
  for (const row of liveRows(at)) {
    if (row.kind !== 'insert' || !row.savedAs) continue;
    const owner = text(at.store.records.get(row.savedAs)!.fields, 'OwnerId');
    const fields: StoredFields = new Map();
    putField(fields, share, 'ParentId', string(row.savedAs));
    putField(fields, share, 'UserOrGroupId', string(owner ?? ''));
    putField(fields, share, 'AccessLevel', string('All'));
    putField(fields, share, 'RowCause', string('Owner'));
    at.store.records.insert(share, fields, { id: at.store.records.mint(SHARE_ID_PREFIX), now: at.now });
  }
};

const moveOwnerShare: Phase = (at) => {
  const share = at.host.sobject(`${at.describe.name.slice(0, -'__c'.length)}__Share`);
  for (const row of liveRows(at)) {
    if (row.kind !== 'update' || !row.savedAs || !row.prior) continue;
    const owner = text(at.store.records.get(row.savedAs)!.fields, 'OwnerId');
    if (owner === text(row.prior.fields, 'OwnerId')) continue;
    if (!share) throw new NotImplementedError(`the owner share row of ${at.describe.name}, whose schema has no __Share object`, at.host.loc, 'project-data');
    const shares = at.store.records.rowsOf(share).filter((r) => text(r.fields, 'ParentId') === row.savedAs);
    for (const held of shares) {
      const cause = text(held.fields, 'RowCause');
      if (cause === 'Owner') at.store.records.update(held.id, (fields) => putField(fields, share, 'UserOrGroupId', string(owner ?? '')), { now: at.now });
      else if (cause === 'Manual') at.store.records.delete(held.id);
    }
  }
};

export const share: PlatformFamily = {
  family: 'share objects',
  objects: [
    {
      object: 'other standard objects that are private or read only',
      matches: isOtherSharedStandard,
      plans: {
        insert: STANDARD.after('write', refuseOtherStandard, { touches: ['OwnerId'] }).pinnedBy(PROBE),
        update: PLAIN,
        delete: PLAIN,
        undelete: PLAIN,
      },
    },
    {
      object: 'share objects of custom objects',
      matches: isShareTable,
      plans: {
        insert: STANDARD.after('customValidation', refuseShare, { touches: ['AccessLevel', 'UserOrGroupId', 'ParentId'] }).before('write', prepareShare, { touches: ['RowCause', 'AccessLevel', 'ParentId', 'UserOrGroupId'] }).pinnedBy(PROBE),
        update: STANDARD.after('customValidation', refuseTrivialUpdate, { touches: ['AccessLevel', 'UserOrGroupId', 'RowCause'] }).pinnedBy(PROBE),
        delete: PLAIN,
        undelete: PLAIN,
      },
    },
    {
      object: 'private and read only custom objects',
      matches: isSharedCustom,
      plans: {
        insert: STANDARD.after('write', addOwnerShare, { touches: ['OwnerId'] }).pinnedBy(PROBE),
        update: STANDARD.after('write', moveOwnerShare, { touches: ['OwnerId'] }).pinnedBy(PROBE),
        delete: PLAIN,
        undelete: PLAIN,
      },
    },
    {
      object: 'custom objects that are public read/write inside only',
      matches: isSharedOutsideOnly,
      plans: {
        insert: PLAIN,
        update: STANDARD.after('write', moveOwnerShare, { touches: ['OwnerId'] }).pinnedBy('tests/Tst_ReadWriteShareRows'),
        delete: PLAIN,
        undelete: PLAIN,
      },
    },
  ],
};
