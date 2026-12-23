// Platform layer, family Accounts: with Person Accounts on, an Account insert with LastName is a person account and makes its person contact (docs/explanation/design/saves.md).
//
// | Behaviour                                                                                                  | Phase                  | Org setting    | Case                                  | Documentation                              |
// | ---------------------------------------------------------------------------------------------------------- | ---------------------- | -------------- | ------------------------------------- | ------------------------------------------ |
// | LastName without Name is a person account: IsPersonAccount true and the PersonAccount record type, seen by before triggers | before beforeSaveFlows | personAccounts | person/001, person/002          | api: person accounts in the API            |
// | Name without LastName is a business account: IsPersonAccount false and the default record type                | before beforeSaveFlows | personAccounts | person/001, person/002                | api: person accounts in the API            |
// | Neither Name nor LastName is refused: REQUIRED_FIELD_MISSING on Name                                          | before customValidation | personAccounts | person/001                            | none                                       |
// | A person account makes a person contact (FirstName, LastName, AccountId) and gets its PersonContactId         | after write            | personAccounts | person/001, person/002                | api: person accounts in the API            |
// | The person contact is saved with no Contact trigger, once per person row, not a DML statement                 | created plans          | personAccounts | person/001, person/002                | none                                       |
// | One insert of business and person accounts runs the Account triggers once over all rows                       | standard plan          | personAccounts | person/002                            | none                                       |
//
// Not built (a Gap): Name and LastName both set, a person field (Salutation, MiddleName, Suffix, PersonXxx) on an insert, an update, delete or undelete of a person account.
// Name of a person account on read ("First Last") is out of scope: the stored Name stays empty, as the org's triggers see it.
// Without Person Accounts the Account save runs the standard plan: every difference needs the setting.
// Documentation is under developer.salesforce.com/docs/atlas.en-us.api.meta/api/ (sforce_api_guidelines_personaccounts.htm): where to look, never the evidence.

import { NotImplementedError, boolean, string, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { putField, type StoredFields } from '../order-of-execution/stored-row.ts';
import type { CreatedFields } from '../order-of-execution/created.ts';
import { failRow } from '../order-of-execution/custom-validation.ts';
import { record, sobject } from '../order-of-execution/rows.ts';
import { STANDARD, type PlatformFamily } from '../order-of-execution/save-plan.ts';
import { liveRows, type Attempt, type Phase } from '../order-of-execution/types.ts';

/** The plan probe that pinned the person account and its person contact. */
const PROBE = 'person/001-person-account-insert-with-last-name.apex';

/** The fields a person account carries besides LastName and FirstName: not copied to the person contact yet. */
const UNBUILT_PERSON_FIELD = /^(person.+|salutation|middlename|suffix)$/;

const text = (fields: StoredFields, name: string): string | null => {
  const v = fields.get(name.toLowerCase())?.value;
  return v?.t === 'String' && v.v !== '' ? v.v : null;
};

const isPersonAccount = (fields: StoredFields): boolean => {
  const v = fields.get('ispersonaccount')?.value;
  return v?.t === 'Boolean' && v.v;
};

/** The record type the plan gives a row: the one of its kind (a person type for a person account, else the default) in the mirror's describe. */
function recordTypeOf(at: Attempt, person: boolean): string {
  const types = at.describe.recordTypes ?? [];
  const found = person ? types.find((t) => t.developerName === 'PersonAccount') : types.find((t) => t.default && !t.master);
  if (!found?.id) throw new NotImplementedError(`the ${person ? 'PersonAccount' : 'default'} record type of Account, which the schema lacks`, at.ctx.loc);
  return found.id;
}

/** Whether a new row is a person account: it names a LastName and no Name. Both is a Gap; neither is refused later. */
function isPerson(at: Attempt, fields: StoredFields): boolean | null {
  const name = text(fields, 'Name');
  const last = text(fields, 'LastName');
  if (name && last) throw new NotImplementedError('an Account with both Name and LastName', at.ctx.loc);
  return last ? true : name ? false : null;
}

/**
 * A row's kind is filled for the before triggers to see: IsPersonAccount and the record type (case person/001, person/002). The caller's record does not get them.
 * It runs before the before-save flows, as whichever of the two phases comes first fills the defaults of that record type (default-fields.ts).
 */
const fillKind: Phase = (at) => {
  for (const row of liveRows(at)) {
    const fields = sobject(row.record).fields;
    const person = isPerson(at, fields);
    if (person === null) continue;
    if (person) {
      for (const f of fields.keys()) if (UNBUILT_PERSON_FIELD.test(f) && fields.get(f)!.value !== null) throw new NotImplementedError(`an Account insert with ${fields.get(f)!.name}, which a person contact copies`, at.ctx.loc);
    }
    row.filled ??= new Map();
    row.filled.set('ispersonaccount', { name: 'IsPersonAccount', value: boolean(person) });
    if (!text(fields, 'RecordTypeId')) row.filled.set('recordtypeid', { name: 'RecordTypeId', value: string(recordTypeOf(at, person)) });
  }
};

/** An Account with neither Name nor LastName is refused on Name (case person/001). */
const refuseNameless: Phase = (at) => {
  for (const row of liveRows(at)) {
    if (isPerson(at, sobject(row.incoming!).fields) === null) failRow(at, row, [{ code: 'REQUIRED_FIELD_MISSING', message: 'Required fields are missing: [Name]', fields: ['Name'] }]);
  }
};

/** A person account makes its person contact, saved by the plan of its own, and gets its PersonContactId (case person/001, person/002). */
const makePersonContacts: Phase = (at) => {
  const contact = at.ctx.sobject('Contact');
  if (!contact) throw new NotImplementedError('Contact, made by a person account, is not in the schema', at.ctx.loc);
  const made = liveRows(at).filter((row) => row.savedAs && isPersonAccount(at.store.records.get(row.savedAs)!.fields));
  if (!made.length) return;
  const records = made.map((row) => {
    const held = at.store.records.get(row.savedAs!)!.fields;
    const fields: CreatedFields = new Map();
    const put = (name: string, value: Value | null) => {
      if (value) putField(fields, contact, name, value);
    };
    put('AccountId', string(row.savedAs!));
    put('IsPersonAccount', boolean(true));
    for (const name of ['FirstName', 'LastName', 'OwnerId']) {
      const v = held.get(name.toLowerCase())?.value;
      put(name, v && v.t === 'String' ? v : null);
    }
    return fields;
  });
  const results = at.saveCreated('Account', 'Contact', 'insert', records);
  made.forEach((row, i) => {
    const refused = results[i]!.errors;
    if (refused.length) return failRow(at, row, refused);
    at.store.records.update(
      row.savedAs!,
      (fields) => {
        fields.set('personcontactid', { name: 'PersonContactId', value: string(results[i]!.id!) });
      },
      { asIs: true },
    );
  });
};

/** The Account changes of a person account are not recorded: a Gap, where a business account saves as usual. */
const gapPersonRows: Phase = (at) => {
  for (const row of liveRows(at)) {
    const held = row.id ? at.store.records.get(row.id) : undefined;
    if (held && isPersonAccount(held.fields)) {
      throw new NotImplementedError(`a ${row.kind} of a person account`, at.ctx.loc);
    }
  }
};

/** The person contact is written as it is made: no Contact trigger (case person/001). Its trigger copy is the record itself. */
const copyRows: Phase = (at) => {
  for (const row of liveRows(at)) row.incoming = record(at.describe as SObjectDescribe, sobject(row.record).fields);
};

const TOUCHES = ['Name', 'LastName', 'FirstName', 'IsPersonAccount', 'RecordTypeId', 'PersonContactId'];

const insertPlan = STANDARD.before('beforeSaveFlows', fillKind, { when: 'personAccounts', touches: TOUCHES })
  .before('customValidation', refuseNameless, { when: 'personAccounts', touches: ['Name', 'LastName'] })
  .after('write', makePersonContacts, { when: 'personAccounts', touches: TOUCHES })
  .pinnedBy(PROBE);

// The standard plan for a business account, a Gap for a person one: the probe records the Account's phases in the person-accounts variant.
const changePlan = STANDARD.before('beforeTriggers', gapPersonRows, { when: 'personAccounts', touches: ['IsPersonAccount'] }).pinnedBy(PROBE);

export const accounts: PlatformFamily = {
  family: 'accounts',
  objects: [{ object: 'Account', plans: { insert: insertPlan, update: changePlan, delete: changePlan, undelete: changePlan } }],
  created: [
    {
      object: 'Contact',
      by: 'Account',
      plans: { insert: STANDARD.without(['beforeTriggers', 'afterTriggers'], { touches: [] }).before('customValidation', copyRows, { touches: [] }).pinnedBy(PROBE) },
    },
  ],
};
