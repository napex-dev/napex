// Platform layer, family Campaigns: a new Campaign makes its two member statuses, and a CampaignMember takes its Status and HasResponded from them (docs/explanation/design/saves.md).
//
// | Behaviour                                                                                   | Phase                   | Org setting | Case    | Documentation                             |
// | ------------------------------------------------------------------------------------------- | ----------------------- | ----------- | ------- | ----------------------------------------- |
// | A new Campaign has the statuses Sent (default, not responded) and Responded (responded)     | after write             | none        | dml/471 | object_reference: CampaignMemberStatus    |
// | In a test it gets no rows, and a campaign with none still has those two for its members     | both                    | none        | tests/Tst_CampaignStatuses | none                   |
// | A member takes the status it names, in the status's own case, else the default status       | before beforeSaveFlows  | none        | dml/471 | object_reference: CampaignMember, Status  |
// | HasResponded is its status's, on insert and when an update changes the status               | before beforeSaveFlows  | none        | dml/471 | object_reference: CampaignMember          |
// | A status label the campaign already has is refused                                          | before write            | none        | dml/479 | none                                      |
// | Rows of one call with the same new label are one record                                     | after write             | none        | dml/479 | none                                      |
// | A second membership of a contact or lead in a campaign is refused                          | after customValidation  | none        | dml/471 | none                                      |
//
// Outside a test, a campaign with no status rows (a seeded one) leaves its members as written.

import { boolean, integer, string, type Value } from '@napex/plugin-api';
import type { CreatedFields } from '../order-of-execution/created.ts';
import { failRow, refuseOnError } from '../order-of-execution/custom-validation.ts';
import { sobject } from '../order-of-execution/rows.ts';
import { STANDARD, type PlatformFamily } from '../order-of-execution/save-plan.ts';
import { stringField as text, type StoredFields } from '../order-of-execution/stored-row.ts';
import { makeCopies } from '../order-of-execution/trigger-copies.ts';
import { createdDescribe, liveRows, type Attempt, type Phase } from '../order-of-execution/types.ts';

/** The plan probe: the statuses a new Campaign has, and its members. */
const PROBE = 'dml/471-campaign-member-status.apex';

const BY = 'Campaign';

const slot = (name: string, value: Value): [string, { name: string; value: Value }] => [name.toLowerCase(), { name, value }];

const statusRow = (campaign: string, label: string, responded: boolean, order: number): CreatedFields =>
  new Map([slot('CampaignId', string(campaign)), slot('Label', string(label)), slot('IsDefault', boolean(order === 1)), slot('HasResponded', boolean(responded)), slot('SortOrder', integer(order))]);

/** A test's new campaign gets no status rows. */
const makeStatuses: Phase = (at) => {
  if (at.ctx.runningTest()) return;
  for (const row of liveRows(at)) {
    const id = row.savedAs!;
    refuseOnError(at, row, at.saveCreated(BY, 'CampaignMemberStatus', 'insert', [statusRow(id, 'Sent', false, 1), statusRow(id, 'Responded', true, 2)]));
  }
};

/** The member statuses of a campaign, as stored. */
function statusesOf(at: Attempt, campaign: string): StoredFields[] {
  const describe = createdDescribe(at, 'CampaignMemberStatus', 'CampaignMember');
  const rows = at.store.records.rowsOf(describe).map((r) => r.fields).filter((f) => text(f, 'CampaignId') === campaign);
  // A test's campaign with no rows of its own has the two all the same (case tests/Tst_CampaignStatuses).
  return rows.length || !at.ctx.runningTest() ? rows : [statusFields('Sent', false, true), statusFields('Responded', true, false)];
}

const statusFields = (label: string, responded: boolean, isDefault: boolean): StoredFields =>
  new Map([slot('Label', string(label)), slot('HasResponded', boolean(responded)), slot('IsDefault', boolean(isDefault))]);

function put(fields: StoredFields, name: string, value: Value): void {
  const [key, held] = slot(name, value);
  fields.set(key, held);
}

/** Before any automation: a new member, and an update that changes the status, take the status's Label and HasResponded. */
const takeStatus: Phase = (at) => {
  const rows = liveRows(at);
  makeCopies(at, rows);
  for (const row of rows) {
    if (!row.incoming) continue;
    const { fields } = sobject(row.incoming);
    const given = text(fields, 'Status')?.toLowerCase();
    if (row.prior && given === text(row.prior.fields, 'Status')?.toLowerCase()) continue;
    const statuses = statusesOf(at, text(fields, 'CampaignId') ?? '');
    if (!statuses.length) continue;
    const named = statuses.find((s) => text(s, 'Label')?.toLowerCase() === given);
    const status = named ?? statuses.find((s) => s.get('isdefault')?.value?.v === true);
    if (!status) continue;
    put(fields, 'Status', string(text(status, 'Label')!));
    put(fields, 'HasResponded', boolean(status.get('hasresponded')?.value?.v === true));
  }
};

/** A contact or lead is a member of a campaign once (case dml/471). */
const oneMembership: Phase = (at) => {
  const members = createdDescribe(at, 'CampaignMember', 'CampaignMember');
  const keyOf = (fields: StoredFields) => `${text(fields, 'CampaignId')} ${text(fields, 'ContactId') ?? text(fields, 'LeadId')}`;
  const held = new Set(at.store.records.rowsOf(members).map((r) => keyOf(r.fields)));
  for (const row of liveRows(at)) {
    const key = keyOf(sobject(row.incoming!).fields);
    if (held.has(key)) failRow(at, row, [{ code: 'DUPLICATE_VALUE', message: 'Already a campaign member.', fields: [] }]);
    held.add(key);
  }
};

/** A status's campaign and label, without regard to case. */
const labelKey = (fields: StoredFields): string => `${text(fields, 'CampaignId')} ${text(fields, 'Label')?.toLowerCase()}`;

const TAKEN = 'Name already exists. Enter a unique name.: Member Status';

/** A label the campaign's stored rows already hold is refused (case dml/479). */
const newLabel: Phase = (at) => {
  const describe = createdDescribe(at, 'CampaignMemberStatus', 'CampaignMember');
  const held = new Set(at.store.records.rowsOf(describe).map((r) => labelKey(r.fields)));
  for (const row of liveRows(at)) {
    if (held.has(labelKey(sobject(row.incoming!).fields))) failRow(at, row, [{ code: 'FIELD_INTEGRITY_EXCEPTION', message: TAKEN, fields: ['Label'] }]);
  }
};

/** Rows of one call that name the same new status are one record: the first one's Id and label, the last one's other fields (case dml/479). */
const oneStatus: Phase = (at) => {
  const first = new Map<string, string>();
  for (const row of liveRows(at)) {
    const fields = sobject(row.incoming!).fields;
    const key = labelKey(fields);
    const held = first.get(key);
    if (!held) {
      first.set(key, row.savedAs!);
      continue;
    }
    at.store.records.update(held, (stored) => {
      for (const [name, slot] of fields) if (name !== 'id' && name !== 'label') stored.set(name, slot);
    });
    at.store.records.purge(row.savedAs!);
    row.savedAs = held;
  }
};

const touches = ['Status', 'HasResponded'];

const plain = STANDARD.pinnedBy(PROBE);

export const campaigns: PlatformFamily = {
  family: 'campaigns',
  objects: [
    { object: 'Campaign', plans: { insert: STANDARD.after('write', makeStatuses, { touches: [] }).pinnedBy(PROBE), update: plain, delete: plain, undelete: plain } },
    {
      object: 'CampaignMember',
      plans: {
        insert: STANDARD.before('beforeSaveFlows', takeStatus, { touches }).after('customValidation', oneMembership, { touches: [] }).pinnedBy(PROBE),
        update: STANDARD.before('beforeSaveFlows', takeStatus, { touches }).pinnedBy(PROBE),
        delete: plain,
        undelete: plain,
      },
    },
    {
      object: 'CampaignMemberStatus',
      plans: {
        insert: STANDARD.before('write', newLabel, { touches: [] }).after('write', oneStatus, { touches: [] }).pinnedBy(PROBE),
        update: plain,
        delete: plain,
        undelete: plain,
      },
    },
  ],
  created: [{ object: 'CampaignMemberStatus', by: BY, plans: { insert: plain } }],
};
