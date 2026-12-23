// Datacloud.FindDuplicates and FindDuplicatesByIds: what each record's duplicate rules find, a result per input record (case soql/247).

import { ApexException, NotImplementedError, boolean, definePlugin, sobjectOf, type ApexObject, type DuplicateRule, type NativeContext, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { listOf } from './database-results.ts';
import { found, leavesOut, type DuplicateFound } from './duplicate-rules.ts';
import { standardContactMatches } from './standard-contact-match.ts';
import { orgStore, rowsNamed } from './org-store.ts';
import type { StoredFields } from './order-of-execution/stored-row.ts';

interface Checked {
  describe: SObjectDescribe;
  fields: StoredFields;
  /** The stored record's Id, which does not match itself; none for a record given as a value. */
  id: string | null;
  /** An Id no record has: its object's rules run and find nothing. */
  gone?: true;
}

const refused = (message: string) => new ApexException('System.HandledException', message);

const itemsOf = (list: Value | undefined): Value[] => (list?.t === 'Ref' ? ((list.v.native as { items?: Value[] } | undefined)?.items ?? []) : []);

const STANDARD_CONTACT_RULE = 'Standard_Contact_Duplicate_Rule';

/** The most records one call checks (case soql/318). */
const BATCH = 50;
const overBatch = () => refused('The number of records to check is greater than the permitted batch size.');

/** Whether the run's standard Contact rule checks the object: its row is active, and source does not define a rule of its name itself. */
const standardApplies = (ctx: NativeContext, describe: SObjectDescribe): boolean =>
  describe.name === 'Contact' && hasActiveRuleRow(ctx, 'Contact', STANDARD_CONTACT_RULE) && !describe.duplicateRules?.some((r) => r.name === STANDARD_CONTACT_RULE);

function rulesOf(ctx: NativeContext, describe: SObjectDescribe, byId = false): readonly DuplicateRule[] {
  const rules = describe.duplicateRules;
  if (!rules?.length) {
    // The org names a custom object by its Id there when asked by record Id, and that differs per org.
    if (describe.name.endsWith('__c') && byId) throw new NotImplementedError(`findDuplicatesByIds of a ${describe.name} Id no record has`, ctx.loc);
    // A new org's standard rules are rows the run can query, and their fuzzy matching is not built.
    if (hasActiveRuleRow(ctx, describe.name)) throw new NotImplementedError(`matching with the standard duplicate rule of ${describe.name}`, ctx.loc);
    throw refused(`No duplicate rules are defined for the ${describe.name} object.`);
  }
  return [...rules].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

const hasActiveRuleRow = (ctx: NativeContext, object: string, name?: string): boolean =>
  rowsNamed(ctx, 'DuplicateRule').some((r) => {
    const of = r.fields.get('sobjecttype')?.value;
    const active = r.fields.get('isactive')?.value;
    const developerName = r.fields.get('developername')?.value;
    return of?.t === 'String' && of.v === object && active?.t === 'Boolean' && active.v === true && (!name || (developerName?.t === 'String' && developerName.v === name));
  });

/** The standard Contact rule's finding: it allows the save of what it finds, with its alert (case soql/318). */
function standardFinding(ctx: NativeContext, record: Checked): DuplicateFound {
  const ids = record.gone ? [] : standardContactMatches(ctx, record.fields, record.id);
  const matches = [{ rule: 'Standard_Contact_Match_Rule_v1_1', entityType: 'Contact', ids, standard: true as const }];
  return { rule: STANDARD_CONTACT_RULE, entityType: 'Contact', allowSave: ids.length > 0, message: ids.length ? 'Duplicate Alert' : null, matches, listed: true };
}

const checkOf = (ctx: NativeContext, record: Checked) => ({ ctx, store: orgStore(ctx), describe: record.describe, insert: true, set: new Set(record.fields.keys()), fields: record.fields, id: record.id, sameCall: new Set<string>() });

/** What each rule that checks the record finds; a rule whose conditions leave it out is not listed. */
function findingsFor(ctx: NativeContext, record: Checked): DuplicateFound[] {
  const standard = standardApplies(ctx, record.describe) ? standardFinding(ctx, record) : undefined;
  const rules = standard && !record.describe.duplicateRules?.length ? [] : rulesOf(ctx, record.describe, record.gone);
  const listed = rules.filter((rule) => !leavesOut(checkOf(ctx, record), rule)).map((rule) => findingOf(ctx, record, rule));
  if (standard && listed.length) throw new NotImplementedError("the order of Contact's standard duplicate rule among the source's", ctx.loc);
  return standard ? [standard] : listed;
}

/** One rule's finding: its alert text when a record matches, else no message. */
function findingOf(ctx: NativeContext, record: Checked, rule: DuplicateRule): DuplicateFound {
  if (rule.onInsert !== 'Block') throw new NotImplementedError(`FindDuplicates with the duplicate rule ${rule.name}, whose action is ${rule.onInsert}`, ctx.loc);
  const matches = record.gone ? rule.matchRules.map((use) => ({ rule: use.name, entityType: use.object, ids: [] })) : found(checkOf(ctx, record), rule, true);
  const message = matches.some((m) => m.ids.length) ? (rule.alertText ?? '') : null;
  return { rule: rule.name, entityType: record.describe.name, allowSave: false, message, matches, listed: true };
}

function resultsOf(ctx: NativeContext, records: Checked[]): Value {
  const results = records.map((record) => ctx.newObject({ name: 'Datacloud.FindDuplicatesResult', args: [] }, findingsFor(ctx, record)));
  return listOf(ctx, 'Datacloud.FindDuplicatesResult', results);
}

function givenRecords(ctx: NativeContext, list: Value | undefined): Checked[] {
  const items = itemsOf(list);
  if (!items.length) throw refused('The list of records to check is null or empty.');
  if (items.length > BATCH) throw overBatch();
  const records = items.map((item) => {
    const s = item?.t === 'Ref' ? sobjectOf(item.v) : undefined;
    if (!s) throw new NotImplementedError('FindDuplicates of a list holding null', ctx.loc);
    const id = s.fields.get('id')?.value;
    return { describe: s.describe, fields: s.fields as StoredFields, id: id?.t === 'String' ? id.v : null };
  });
  if (records.some((r) => r.describe.name !== records[0]!.describe.name)) throw new NotImplementedError('FindDuplicates of records of several objects', ctx.loc);
  return records;
}

function storedRecords(ctx: NativeContext, list: Value | undefined): Checked[] {
  const ids = itemsOf(list);
  if (!ids.length) throw refused('The list of records to check is null or empty.');
  // An Id named twice is checked once, and counts once against the batch (case soql/318).
  const distinct = [...new Map(ids.map((id) => [id?.t === 'String' ? id.v : id, id])).values()];
  if (distinct.length > BATCH) throw overBatch();
  const records = distinct.map((id): Checked => {
    if (id?.t !== 'String') throw new NotImplementedError('findDuplicatesByIds of a list holding null', ctx.loc);
    const held = orgStore(ctx).records.get(id.v);
    if (held?.deleted) throw new NotImplementedError('findDuplicatesByIds of a deleted record', ctx.loc);
    if (held) return { describe: held.describe, fields: held.fields, id: held.id };
    const describe = ctx.sobjectByKeyPrefix(id.v.slice(0, 3));
    if (!describe) throw new NotImplementedError(`findDuplicatesByIds of the Id ${id.v}, whose key prefix the schema does not list`, ctx.loc);
    return { describe, fields: new Map(), id: id.v, gone: true };
  });
  // The org answers a list of only unknown Ids with a result each, and drops them from a list that names a record too (case soql/318).
  const stored = records.filter((r) => !r.gone);
  return stored.length ? stored : records;
}

const findingsOf = (self: Value) => (self as { v: ApexObject }).v.native as DuplicateFound[];

export const findDuplicatesPlugin = definePlugin({
  name: 'stdlib/find-duplicates',
  register(r) {
    r.defineClass('FindDuplicates', {
      namespace: 'Datacloud',
      statics: {
        findDuplicates: { params: ['List<SObject>'], returns: 'List<Datacloud.FindDuplicatesResult>', impl: (ctx: NativeContext, [list]: Value[]) => resultsOf(ctx, givenRecords(ctx, list)) },
      },
    });
    r.defineClass('FindDuplicatesByIds', {
      namespace: 'Datacloud',
      statics: {
        findDuplicatesByIds: { params: ['List<Id>'], returns: 'List<Datacloud.FindDuplicatesResult>', impl: (ctx: NativeContext, [list]: Value[]) => resultsOf(ctx, storedRecords(ctx, list)) },
      },
    });
    r.defineClass('FindDuplicatesResult', {
      namespace: 'Datacloud',
      instance: {
        isSuccess: { params: [], returns: 'Boolean', impl: () => boolean(true) },
        getErrors: { params: [], returns: 'List<Database.Error>', impl: (ctx: NativeContext) => listOf(ctx, 'Database.Error', []) },
        getDuplicateResults: {
          params: [],
          returns: 'List<Datacloud.DuplicateResult>',
          impl: (ctx: NativeContext, self: Value) => listOf(ctx, 'Datacloud.DuplicateResult', findingsOf(self).map((f) => ctx.newObject({ name: 'Datacloud.DuplicateResult', args: [] }, f))),
        },
      },
    });
  },
});
