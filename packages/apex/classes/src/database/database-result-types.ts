// Database.MergeResult, Database.LeadConvertResult and Database.EmptyRecycleBinResult as types: declared, read from JSON, their getters (case dml/243).

import { resultJson } from './database-results.ts';
import { errorsOf, result, succeeded } from './database-results.ts';
import { boolean, defineNativeClasses, string, type NativeContext, type Value } from '@napex/apex-model';

const idOf = (self: Value, key: string): Value => {
  const state = result(self);
  const id = key === 'id' ? state.result.id : (state.ids?.[key] ?? null);
  return id === null ? null : string(id);
};

const getter = (key: string) => ({ params: [], returns: 'Id', impl: (_: NativeContext, self: Value) => idOf(self, key) });

const common = {
  isSuccess: { params: [], returns: 'Boolean', impl: (_: NativeContext, self: Value) => boolean(succeeded(result(self).result)) },
  getErrors: { params: [], returns: 'List<Database.Error>', impl: (ctx: NativeContext, self: Value) => errorsOf(ctx, result(self).result) },
};

const idList = (key: string) => ({
  params: [],
  returns: 'List<Id>',
  impl: (ctx: NativeContext, self: Value) => {
    const ids = result(self).lists?.[key];
    return ids ? ctx.listOf('Id', ids.map(string)) : null;
  },
});

export const databaseResultTypesClasses = defineNativeClasses({
  name: 'apex-classes/database-result-types',
  register(r) {
    r.defineClass('EmptyRecycleBinResult', { namespace: 'Database', json: resultJson, instance: { ...common, getId: getter('id') } });
    r.defineClass('MergeResult', {
      namespace: 'Database',
      json: resultJson,
      instance: { ...common, getId: getter('id'), getMergedRecordIds: idList('mergedrecordids'), getUpdatedRelatedIds: idList('updatedrelatedids') },
    });
    r.defineClass('LeadConvertResult', {
      namespace: 'Database',
      json: resultJson,
      instance: {
        ...common,
        getLeadId: getter('leadid'),
        getAccountId: getter('accountid'),
        getContactId: getter('contactid'),
        getOpportunityId: getter('opportunityid'),
        getRelatedPersonAccountId: getter('relatedpersonaccountid'),
      },
    });
  },
});
