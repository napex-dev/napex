// What a duplicate rule's refusal hands back (case dml/145): Database.DuplicateError and the Datacloud.DuplicateResult, MatchResult and MatchRecord it carries. Only the members the case reads.

import { rowError } from './database-results.ts';
import { NotImplementedError, boolean, defineNativeClasses, integer, sobjectOf, string, type ApexObject, type NativeContext, type Value } from '@napex/apex-model';
import { dropLookups, matchRecordQuery, type DuplicateFound } from '@napex/org/saving';

type Match = DuplicateFound['matches'][number];

const native = <T>(self: Value) => (self as { v: ApexObject }).v.native as T;

function matchedRecord(ctx: NativeContext, { entityType, id, listed, standard }: Matched): Value {
  const rows = ctx.query(matchRecordQuery(entityType, id, !!listed, !!standard, ctx.loc));
  const record = native<{ items: Value[] }>(rows).items[0] ?? null;
  if (standard) dropLookups(sobjectOf((record as { v: ApexObject }).v)!);
  return record;
}

interface Matched {
  entityType: string;
  id: string;
  listed?: true;
  standard?: true;
}

function matching(ctx: NativeContext, self: Value): Match {
  const m = native<Match>(self);
  if (!m.ids.length) throw new NotImplementedError('the rule and entity type of a match result that holds no record', ctx.loc);
  return m;
}

export const duplicateResultsClasses = defineNativeClasses({
  name: 'apex-classes/duplicate-results',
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
            return ctx.listOf('Datacloud.MatchResult', matches.map((m) => ctx.newObject({ name: 'Datacloud.MatchResult', args: [] }, { ...m, listed })));
          },
        },
      },
    });
    r.defineClass('MatchResult', {
      namespace: 'Datacloud',
      instance: {
        getRule: { params: [], returns: 'String', impl: (ctx: NativeContext, self: Value) => string(matching(ctx, self).rule) },
        getEntityType: { params: [], returns: 'String', impl: (ctx: NativeContext, self: Value) => string(native<Match>(self).standard ? native<Match>(self).entityType : matching(ctx, self).entityType) },
        isSuccess: { params: [], returns: 'Boolean', impl: () => boolean(true) },
        getSize: { params: [], returns: 'Integer', impl: (_: NativeContext, self: Value) => integer(native<Match>(self).ids.length) },
        getMatchRecords: {
          params: [],
          returns: 'List<Datacloud.MatchRecord>',
          impl: (ctx: NativeContext, self: Value) => {
            const m = native<Match & { listed?: true }>(self);
            return ctx.listOf('Datacloud.MatchRecord', m.ids.map((id) => ctx.newObject({ name: 'Datacloud.MatchRecord', args: [] }, { entityType: m.entityType, id, listed: m.listed, standard: m.standard })));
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
        getMatchConfidence: { params: [], returns: 'Double', impl: (): Value => ({ t: 'Double', v: 100 }) },
      },
    });
  },
});
