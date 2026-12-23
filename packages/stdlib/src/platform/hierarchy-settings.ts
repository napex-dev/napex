// Platform layer, family Hierarchy custom settings: SetupOwnerId defaults to the organization on insert, the row gets its Name, and an owner has one row (docs/explanation/design/saves.md).
//
// | Behaviour                                                              | Phase                  | Org setting | Case                       | Documentation                                 |
// | ---------------------------------------------------------------------- | ---------------------- | ----------- | -------------------------- | --------------------------------------------- |
// | SetupOwnerId defaults to the organization on insert                    | before write           | none        | settings/014, order/009    | Apex Developer Guide, Custom Settings Methods |
// | A second row for an owner, in the store or earlier in the list: DUPLICATE_VALUE | after customValidation | none | settings/014, order/009    | Apex Developer Guide, Custom Settings Methods |
// | Name is the first 15 characters of the Id (the organization's row), "<label> (User)" (a user's) or "<label> (Profile)" (a profile's), whatever the row sets | before write | none | order/009, settings/015 | Apex Developer Guide, Custom Settings Methods |
// | Update and delete                                                      | standard plan          | none        | settings/004               | (the recording shows nothing special)         |
//
// An undelete has no plan: no recording undeletes a custom setting, so it is a Gap.

import { NotImplementedError, findField, sobjectOf, string, type SObjectDescribe } from '@napex/plugin-api';
import type { StoredFields } from '../order-of-execution/stored-row.ts';
import { failRow } from '../order-of-execution/custom-validation.ts';
import { nextId } from '../order-of-execution/rows.ts';
import { STANDARD, type PlatformFamily } from '../order-of-execution/save-plan.ts';
import { liveRows, type Attempt, type Phase } from '../order-of-execution/types.ts';
import { ORGANIZATION_ID } from '../userinfo.ts';

/** The plan probe that pinned the insert of a hierarchy setting. */
const PROBE = 'order/009-plan-probe-hierarchy-setting.apex';

/** Update and delete: the recording shows nothing special. */
const PLAIN = { plain: 'settings/004' };

/** A hierarchy setting has an owner and an optional Name; a list setting's Name is its key (as settings.ts tells them apart). */
const isHierarchy = (d: SObjectDescribe): boolean => !!d.customSetting && !!findField(d, 'SetupOwnerId') && findField(d, 'Name')?.nillable === true;

/** The owner a new row is saved with: the one it names, else the organization. */
function ownerOf(fields: StoredFields): string {
  const v = fields.get('setupownerid')?.value;
  return v?.t === 'String' && v.v ? v.v : ORGANIZATION_ID;
}

/** The Name the org gives a row, whatever it set (case order/009): the first 15 characters of its Id for the organization's row, "<label> (User)" for a user's, "<label> (Profile)" for a profile's (case settings/015). */
function nameOf(at: Attempt, owner: string, id: string): string {
  if (owner.startsWith('00D')) return id.slice(0, 15);
  if (owner.startsWith('005')) return `${at.describe.label} (User)`;
  if (owner.startsWith('00e')) return `${at.describe.label} (Profile)`;
  throw new NotImplementedError(`the Name of a ${at.describe.name} row owned by ${owner} (only the organization's, a user's and a profile's are recorded)`, at.ctx.loc);
}

/** A new row without a SetupOwnerId is saved as the organization's, and gets its Name. The caller's record keeps null: only the trigger copy is filled. */
const fillOwner: Phase = (at) => {
  for (const row of liveRows(at)) {
    const incoming = sobjectOf(row.incoming!)!;
    const owner = ownerOf(incoming.fields);
    incoming.fields.set('setupownerid', { name: findField(at.describe, 'SetupOwnerId')!.name, value: string(owner) });
    // The Name is made from the Id, so the Id the write stores is chosen here.
    const id = (row.reserved ??= nextId(at.ctx, at.store, at.describe));
    incoming.fields.set('name', { name: findField(at.describe, 'Name')!.name, value: string(nameOf(at, owner, id)) });
  }
};

/** The refusal of a second row for an owner that has one, in the store or earlier in the same list. */
const refuseSecondOwner: Phase = (at) => {
  const listed = new Set<string>();
  for (const row of liveRows(at)) {
    const owner = ownerOf(sobjectOf(row.incoming!)!.fields);
    const taken = listed.has(owner) || at.store.records.rowsOf(at.describe).some((r) => {
      const other = r.fields.get('setupownerid')?.value;
      return other?.t === 'String' && other.v === owner;
    });
    if (taken) failRow(at, row, [{ code: 'DUPLICATE_VALUE', message: `duplicate value found: SetupOwnerId duplicates value on record with id: ${owner}`, fields: [] }]);
    else listed.add(owner);
  }
};

export const hierarchySettings: PlatformFamily = {
  family: 'hierarchy custom settings',
  objects: [
    {
      object: 'hierarchy custom settings',
      matches: isHierarchy,
      plans: {
        insert: STANDARD.after('customValidation', refuseSecondOwner, { touches: ['SetupOwnerId'] }).before('write', fillOwner, { touches: ['SetupOwnerId', 'Name'] }).pinnedBy(PROBE),
        update: PLAIN,
        delete: PLAIN,
      },
    },
  ],
};
