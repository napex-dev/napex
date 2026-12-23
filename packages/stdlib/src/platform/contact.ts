// Platform layer, family Contact: in an org with Contacts to Multiple Accounts, a Contact with an Account has an AccountContactRelation to it, which the platform creates and keeps in step (docs/explanation/design/saves.md).
//
// | Behaviour                                                                                          | Phase                  | Org setting                | Case         | Documentation                            |
// | -------------------------------------------------------------------------------------------------- | ---------------------- | -------------------------- | ------------ | ---------------------------------------- |
// | A Contact insert with an Account creates a direct relation, after the Contact is stored and before its after triggers | after write | contactsToMultipleAccounts | contacts/001 | object_reference: AccountContactRelation |
// | The relation runs its validation rules, its insert and its triggers; a refusal refuses the Contact | created plans          | contactsToMultipleAccounts | contacts/001 | object_reference: AccountContactRelation |
// | A change of Account makes the old direct relation indirect (its update triggers run), then makes the new Account's direct: updated if the Contact has one, inserted if not | after write | contactsToMultipleAccounts | contacts/001 | object_reference: AccountContactRelation |
// | An Account removed from a Contact with other relations is refused, CANNOT_REPARENT_RECORD, before any relation changes | after customValidation | contactsToMultipleAccounts | contacts/001 | object_reference: AccountContactRelation |
// | A deleted Contact's relations go with it, running no triggers                                       | after write            | contactsToMultipleAccounts | contacts/001 | object_reference: AccountContactRelation |
//
// With the setting off a Contact saves by the standard plan: every difference needs the setting.
// Not built (a Gap): an Account removed from a Contact with no other relation, and an undelete. The probe contacts/001 runs in the variant
// multi-account-contacts (sandbar-conformance-acr, the setting enabled by hand in Setup).
// Documentation is under developer.salesforce.com/docs/atlas.en-us.object_reference.meta/object_reference/ (sforce_api_objects_accountcontactrelation.htm): where to look, never the evidence.

import { NotImplementedError, boolean, findField, string, type SObjectDescribe, type Value } from '@napex/plugin-api';
import type { StoredFields } from '../order-of-execution/stored-row.ts';
import type { CreatedFields } from '../order-of-execution/created.ts';
import { failRow, refuseOnError } from '../order-of-execution/custom-validation.ts';
import { remove, sobject } from '../order-of-execution/rows.ts';
import { STANDARD, type PlatformFamily } from '../order-of-execution/save-plan.ts';
import { createdDescribe, liveRows, type Attempt, type Phase } from '../order-of-execution/types.ts';

/** The plan probe that pins the plans of the relations a Contact creates. */
const PROBE = 'contacts/001-plan-probe-account-contact-relation.apex';

const BY = 'Contact';
const RELATION = 'AccountContactRelation';
const SETTING = 'contactsToMultipleAccounts';

const idOf = (fields: StoredFields, name: string): string | null => {
  const v = fields.get(name.toLowerCase())?.value;
  return v?.t === 'String' && v.v ? v.v : null;
};

const describeOf = (at: Attempt): SObjectDescribe => createdDescribe(at, RELATION, 'Contact');

const field = (describe: SObjectDescribe, name: string, value: Value): [string, { name: string; value: Value }] => [name.toLowerCase(), { name: findField(describe, name)!.name, value }];

/** The relations a Contact has in the store, by Account. */
function relationsOf(at: Attempt, describe: SObjectDescribe, contactId: string): Map<string, { id: string; direct: boolean }> {
  const out = new Map<string, { id: string; direct: boolean }>();
  for (const r of at.store.records.rowsOf(describe)) {
    if (idOf(r.fields, 'ContactId') !== contactId) continue;
    out.set(idOf(r.fields, 'AccountId')!, { id: r.id, direct: r.fields.get('isdirect')?.value?.v === true });
  }
  return out;
}

/** The Contact's Account in its stored record. */
const accountOf = (at: Attempt, id: string): string | null => idOf(at.store.records.get(id)!.fields, 'AccountId');

/** A new direct relation: active, as the org makes it (case contacts/001). */
const directRelation = (relation: SObjectDescribe, account: string, contact: string): CreatedFields =>
  new Map([field(relation, 'AccountId', string(account)), field(relation, 'ContactId', string(contact)), field(relation, 'IsDirect', boolean(true)), field(relation, 'IsActive', boolean(true))]);

/** A new Contact with an Account has a direct relation to it, saved with the relation's own plan after the Contact is stored. */
const createRelation: Phase = (at) => {
  const relation = describeOf(at);
  for (const row of liveRows(at)) {
    if (!row.savedAs) continue;
    const account = accountOf(at, row.savedAs);
    if (!account) continue;
    refuseOnError(at, row, at.saveCreated(BY, RELATION, 'insert', [directRelation(relation, account, row.savedAs)]));
  }
};

/**
 * An Account removed from a Contact that has other relations is refused before anything is saved (case contacts/001, part 6). With no other
 * relation the org's answer is not recorded.
 */
const refuseUnlink: Phase = (at) => {
  const relation = describeOf(at);
  for (const row of liveRows(at)) {
    if (!row.prior || !row.incoming) continue;
    const before = idOf(row.prior.fields, 'AccountId');
    const after = idOf(sobject(row.incoming).fields, 'AccountId');
    if (!before || after) continue;
    const others = [...relationsOf(at, relation, row.id!).keys()].filter((a) => a !== before);
    if (!others.length) throw new NotImplementedError('a Contact whose AccountId is removed, with no other AccountContactRelation (not recorded)', at.ctx.loc);
    failRow(at, row, [{ code: 'CANNOT_REPARENT_RECORD', message: 'Before you can make this contact private, you must remove its relationships to other accounts.', fields: ['AccountId'] }]);
  }
};

/**
 * A changed Account: the direct relation to the old Account becomes indirect first (its update triggers run), then the new Account's relation
 * becomes direct, updated when the Contact had one and inserted when not (case contacts/001, parts 2 and 5).
 */
const moveRelation: Phase = (at) => {
  const relation = describeOf(at);
  for (const row of liveRows(at)) {
    if (!row.savedAs || !row.prior) continue;
    const before = idOf(row.prior.fields, 'AccountId');
    const after = accountOf(at, row.savedAs);
    if (before === after) continue;
    if (!after) throw new NotImplementedError(`a Contact whose AccountId is removed (the relation to ${before} is not recorded)`, at.ctx.loc);
    const held = relationsOf(at, relation, row.savedAs);
    const direct = (id: string, value: boolean): CreatedFields => new Map([field(relation, 'Id', string(id)), field(relation, 'IsDirect', boolean(value))]);
    const changes: ['insert' | 'update', CreatedFields][] = [];
    const old = before ? held.get(before) : undefined;
    if (old?.direct) changes.push(['update', direct(old.id, false)]);
    const next = held.get(after);
    if (next) {
      if (!next.direct) changes.push(['update', direct(next.id, true)]);
    } else changes.push(['insert', directRelation(relation, after, row.savedAs)]);
    for (const [kind, fields] of changes) if (refuseOnError(at, row, at.saveCreated(BY, RELATION, kind, [fields]))) break;
  }
};

/** A deleted Contact's relations are deleted with it, and run no triggers (case contacts/001, part 7). */
const dropRelations: Phase = (at) => {
  const relation = describeOf(at);
  for (const row of at.rows) {
    if (!row.id) continue;
    for (const held of relationsOf(at, relation, row.id).values()) remove(at.ctx, at.store, held.id);
  }
};

/** An undelete of a Contact: what happens to its relations is not recorded. */
const refuseUndelete: Phase = (at) => {
  throw new NotImplementedError('an undelete of a Contact in an org with Contacts to Multiple Accounts (not recorded)', at.ctx.loc);
};

const terms = { when: SETTING, touches: ['AccountId'] } as const;

export const contact: PlatformFamily = {
  family: 'contact',
  objects: [
    {
      object: 'Contact',
      plans: {
        insert: STANDARD.after('write', createRelation, terms).pinnedBy(PROBE),
        update: STANDARD.after('customValidation', refuseUnlink, terms).after('write', moveRelation, terms).pinnedBy(PROBE),
        delete: STANDARD.after('write', dropRelations, terms).pinnedBy(PROBE),
        undelete: STANDARD.before('write', refuseUndelete, terms).pinnedBy(PROBE),
      },
    },
  ],
  created: [{ object: RELATION, by: BY, plans: { insert: STANDARD.pinnedBy(PROBE), update: STANDARD.pinnedBy(PROBE) } }],
};
