// What a duplicate rule's refusal hands back (case dml/145): Database.DuplicateError and the Datacloud.DuplicateResult, MatchResult and MatchRecord it carries. Only the members the case reads.

import { NotImplementedError, boolean, definePlugin, integer, sobjectOf, string, type ApexObject, type NativeContext, type Value } from '@napex/plugin-api';
import { listOf, rowError } from './database-results.ts';
import type { DuplicateFound } from './duplicate-rules.ts';

type Match = DuplicateFound['matches'][number];

const native = <T>(self: Value) => (self as { v: ApexObject }).v.native as T;

/**
 * The record a match names, as a query for it returns it: its Id (case dml/145), and from FindDuplicates its Name too (case
 * soql/247). Which fields a standard object's record holds there is not recorded.
 */
function matchedRecord(ctx: NativeContext, { entityType, id, listed, standard }: Matched): Value {
  if (standard) return standardRecord(ctx, id);
  if (listed && !entityType.endsWith('__c')) throw new NotImplementedError(`the fields of a ${entityType} record FindDuplicates matches`, ctx.loc);
  const rows = ctx.query(`SELECT ${listed ? 'Name, ' : ''}Id FROM ${entityType} WHERE Id = '${id}'`);
  return (native<{ items: Value[] }>(rows).items[0] ?? null) as Value;
}

interface Matched {
  entityType: string;
  id: string;
  listed?: true;
  standard?: true;
}

/** A Contact the standard rule matches: the fields of its list that hold a value, with the account and owner but not their lookup fields (case soql/318). */
function standardRecord(ctx: NativeContext, id: string): Value {
  const rows = ctx.query(`SELECT Email, Phone, MobilePhone, Title, Account.Name, Owner.Name, Id, Name FROM Contact WHERE Id = '${id}'`);
  const record = native<{ items: Value[] }>(rows).items[0]!;
  const state = sobjectOf((record as { v: ApexObject }).v)!;
  for (const lookup of ['accountid', 'ownerid']) {
    state.fields.delete(lookup);
    state.queried?.delete(lookup);
  }
  return record;
}

/** A matching rule that found nothing names itself by an Id of the org's, which differs per org. */
function matching(ctx: NativeContext, self: Value): Match {
  const m = native<Match>(self);
  if (!m.ids.length) throw new NotImplementedError('the rule and entity type of a match result that holds no record', ctx.loc);
  return m;
}

export const duplicateResultsPlugin = definePlugin({
  name: 'stdlib/duplicate-results',
  register(r) {
    r.defineClass('DuplicateError', {
      namespace: 'Database',
      superclass: 'Error',
      instance: {
        getDuplicateResult: { params: [], returns: 'Datacloud.DuplicateResult', impl: (ctx: NativeContext, self: Value) => ctx.newObject({ name: 'Datacloud.DuplicateResult', args: [] }, rowError(self).duplicate) },
      },
    });
    r.defineClass('DuplicateResult', {
      namespace: 'Datacloud',
      instance: {
        getDuplicateRule: { params: [], returns: 'String', impl: (_: NativeContext, self: Value) => string(native<DuplicateFound>(self).rule) },
        getDuplicateRuleEntityType: { params: [], returns: 'String', impl: (_: NativeContext, self: Value) => string(native<DuplicateFound>(self).entityType) },
        isAllowSave: { params: [], returns: 'Boolean', impl: (_: NativeContext, self: Value) => boolean(native<DuplicateFound>(self).allowSave) },
        getErrorMessage: {
          params: [],
          returns: 'String',
          impl: (_: NativeContext, self: Value) => {
            const { message } = native<DuplicateFound>(self);
            return message === null ? null : string(message);
          },
        },
        getMatchResults: {
          params: [],
          returns: 'List<Datacloud.MatchResult>',
          impl: (ctx: NativeContext, self: Value) => {
            const { matches, listed } = native<DuplicateFound>(self);
            return listOf(ctx, 'Datacloud.MatchResult', matches.map((m) => ctx.newObject({ name: 'Datacloud.MatchResult', args: [] }, { ...m, listed })));
          },
        },
      },
    });
    r.defineClass('MatchResult', {
      namespace: 'Datacloud',
      instance: {
        getRule: { params: [], returns: 'String', impl: (ctx: NativeContext, self: Value) => string(matching(ctx, self).rule) },
        // The standard Contact rule names Contact even where it found nothing (case soql/318).
        getEntityType: { params: [], returns: 'String', impl: (ctx: NativeContext, self: Value) => string(native<Match>(self).standard ? native<Match>(self).entityType : matching(ctx, self).entityType) },
        isSuccess: { params: [], returns: 'Boolean', impl: () => boolean(true) },
        getSize: { params: [], returns: 'Integer', impl: (_: NativeContext, self: Value) => integer(native<Match>(self).ids.length) },
        getMatchRecords: {
          params: [],
          returns: 'List<Datacloud.MatchRecord>',
          impl: (ctx: NativeContext, self: Value) => {
            const m = native<Match & { listed?: true }>(self);
            return listOf(ctx, 'Datacloud.MatchRecord', m.ids.map((id) => ctx.newObject({ name: 'Datacloud.MatchRecord', args: [] }, { entityType: m.entityType, id, listed: m.listed, standard: m.standard })));
          },
        },
      },
    });
    r.defineClass('MatchRecord', {
      namespace: 'Datacloud',
      instance: {
        getRecord: {
          params: [],
          returns: 'SObject',
          impl: (ctx: NativeContext, self: Value) => matchedRecord(ctx, native<Matched>(self)),
        },
        // An exact match, the one method run here, has confidence 100 (case soql/247).
        getMatchConfidence: { params: [], returns: 'Double', impl: (): Value => ({ t: 'Double', v: 100 }) },
      },
    });
  },
});
