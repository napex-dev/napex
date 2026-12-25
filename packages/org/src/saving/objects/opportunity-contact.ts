// Platform layer, family Opportunity contact: Opportunity.ContactId and the primary OpportunityContactRole are kept as one (case soql/243, docs/explanation/design/saves.md).
//
// | Behaviour                                                                                  | Phase                   | Org setting | Case     | Documentation |
// | ------------------------------------------------------------------------------------------ | ----------------------- | ----------- | -------- | ------------- |
// | An Opportunity inserted with a ContactId makes its primary role                            | after write             | none        | soql/243 | none          |
// | An update of Opportunity.ContactId changes nothing, with or without a primary role         | before write            | none        | soql/243 | none          |
// | The last role a call saves as primary gives the Opportunity its contact                    | after write             | none        | soql/243 | none          |
// | A role is primary exactly when its contact is the Opportunity's, whatever it was saved as  | after write             | none        | soql/243 | none          |
// | A primary role made not primary, or deleted, empties ContactId                             | after or before write   | none        | soql/243 | none          |
//
// | A deleted role is not primary, whether deleted itself or with its contact or Opportunity, which lose it too | before write           | none        | tests/Tst_S88Deletes | none |
// | An undelete of a role is refused; a role deleted with its Opportunity comes back with it, not primary      | before write            | none        | tests/Tst_S88Deletes | none |
//
// OpportunityContactRole takes no triggers.

import { findField, string, type SObjectDescribe, type Value } from '@napex/apex-model';
import { failRow, refuseOnError } from '../order-of-execution/refusal.ts';
import { sobject } from '../order-of-execution/rows.ts';
import { STANDARD, type PlatformFamily } from '../order-of-execution/save-plan.ts';
import type { StoredFields } from '../../records/index.ts';
import { createdDescribe, liveRows, type Attempt, type Phase } from '../order-of-execution/types.ts';

const PROBE = 'soql/243-opportunity-contact-id-and-primary-role.apex';
const ROLE = 'OpportunityContactRole';
const BY = 'Opportunity';

const idOf = (fields: StoredFields | undefined, name: string): string | null => {
  const v = fields?.get(name.toLowerCase())?.value;
  return v?.t === 'String' && v.v ? v.v : null;
};

const isPrimary = (fields: StoredFields | undefined): boolean => fields?.get('isprimary')?.value?.v === true;

function put(describe: SObjectDescribe, fields: StoredFields, name: string, value: Value): void {
  const field = findField(describe, name)!;
  fields.set(field.name.toLowerCase(), { name: field.name, value });
}

export const makePrimaryRole: Phase = (at) => {
  for (const row of liveRows(at)) {
    if (!row.savedAs) continue;
    const contact = idOf(at.store.records.get(row.savedAs)!.fields, 'ContactId');
    if (!contact) continue;
    const role = createdDescribe(at, ROLE, BY);
    const fields = new Map<string, { name: string; value: Value }>();
    put(role, fields, 'OpportunityId', string(row.savedAs));
    put(role, fields, 'ContactId', string(contact));
    put(role, fields, 'IsPrimary', { t: 'Boolean', v: true });
    refuseOnError(at, row, at.saveCreated(BY, ROLE, 'insert', [fields]));
  }
};

export const keepContactId: Phase = (at) => {
  for (const row of liveRows(at)) {
    if (!row.prior || !row.incoming) continue;
    const fields = sobject(row.incoming).fields;
    const stored = row.prior.fields.get('contactid');
    if (idOf(fields, 'ContactId') === idOf(row.prior.fields, 'ContactId')) continue;
    if (stored) fields.set('contactid', { ...stored });
    else fields.delete('contactid');
  }
};

function follow(at: Attempt, of: string, contact: string | null, except?: string): void {
  if (!at.store.records.get(of)) return;
  const role = createdDescribe(at, ROLE, BY);
  const opportunity = at.host.sobject(BY)!;
  at.store.records.update(of, (held) => put(opportunity, held, 'ContactId', contact ? string(contact) : null), { asIs: true });
  for (const other of [...at.store.records.rowsOf(role)]) {
    if (other.id === except || idOf(other.fields, 'OpportunityId') !== of) continue;
    const primary = contact !== null && idOf(other.fields, 'ContactId') === contact;
    if (primary !== isPrimary(other.fields)) at.store.records.update(other.id, (held) => put(role, held, 'IsPrimary', { t: 'Boolean', v: primary }), { asIs: true });
  }
}

const followRole: Phase = (at) => {
  const contacts = new Map<string, string | null>();
  const dropped = new Set<string>();
  const touched = new Set<string>();
  for (const row of liveRows(at)) {
    const saved = row.savedAs ? at.store.records.get(row.savedAs)?.fields : undefined;
    const of = idOf(saved, 'OpportunityId');
    if (!of) continue;
    touched.add(of);
    if (isPrimary(saved)) contacts.set(of, idOf(saved, 'ContactId'));
    else if (isPrimary(row.prior?.fields)) dropped.add(of);
  }
  for (const of of touched) {
    const winner = contacts.get(of);
    const stored = idOf(at.store.records.get(of)?.fields, 'ContactId');
    follow(at, of, winner !== undefined ? winner : dropped.has(of) ? null : stored);
  }
};

function demote(at: Attempt, role: SObjectDescribe, id: string): void {
  const held = at.store.records.get(id)!.fields;
  if (!isPrimary(held)) return;
  const of = idOf(held, 'OpportunityId');
  at.store.records.update(id, (fields) => put(role, fields, 'IsPrimary', { t: 'Boolean', v: false }), { asIs: true });
  if (of) follow(at, of, null, id);
}

const dropRole: Phase = (at) => {
  for (const row of liveRows(at)) if (row.id) demote(at, at.host.sobject(ROLE)!, row.id);
};

export const dropRolesOf = (lookup: 'OpportunityId' | 'ContactId'): Phase => (at) => {
  const role = at.host.sobject(ROLE);
  if (!role) return;
  for (const row of liveRows(at)) {
    for (const held of [...at.store.records.rowsOf(role)]) if (row.id && idOf(held.fields, lookup) === row.id) demote(at, role, held.id);
  }
};

const refuseUndelete: Phase = (at) => {
  for (const row of liveRows(at)) failRow(at, row, [{ code: 'CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY', message: 'Entity type is not undeletable', fields: [] }]);
};

const rolePlan = STANDARD.after('write', followRole, { touches: ['IsPrimary'] }).pinnedBy(PROBE);
const deletePlan = STANDARD.before('write', dropRole, { touches: ['IsPrimary'] }).pinnedBy(PROBE);
const undeletePlan = STANDARD.before('write', refuseUndelete, { touches: [] }).pinnedBy('tests/Tst_S88Deletes.cls');

export const opportunityContact: PlatformFamily = {
  family: 'opportunityContact',
  objects: [{ object: ROLE, plans: { insert: rolePlan, update: rolePlan, delete: deletePlan, undelete: undeletePlan } }],
  created: [{ object: ROLE, by: BY, plans: { insert: STANDARD.pinnedBy(PROBE) } }],
};
