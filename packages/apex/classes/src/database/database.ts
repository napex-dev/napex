// DML against the run's in-memory org: Database methods and savepoints; the save itself is org/ (docs/explanation/design/data.md).
import { dmlOptionsJson } from '../json/json-dml-options.ts';
import { STATUS_CODES } from './status-codes.ts';
import { OPS, RESULT, allOrNone, dml, dmlOptions } from './dml-call.ts';
import { errorsOf, queryText, bindMap, copySaveResult, resultValue, result, rowError, statusCode, strings, succeeded, RESULT_MEMBERS, resultJson, type ResultState } from './database-results.ts';
import { bindNames } from '@napex/org/querying';
import { setSavepoint, releaseSavepoint, rollback, type UndoPoint } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';
import { defineLimits } from '../system/limits-class.ts';
import {
  ApexException,
  NotImplementedError,
  boolean,
  integer,
  javaHash,
  defineNativeClasses,
  nullPointer,
  string,
  idValue,
  type ApexObject,
  type NativeContext,
  type Value,
} from '@napex/apex-model';
import { checkAccessLevel, withAccessLevels } from './access-level.ts';
import type { SaveOptions } from '@napex/org/saving';

const pointOf = (sp: Value): UndoPoint => (sp as { v: ApexObject }).v.native as UndoPoint;

export const databaseClasses = defineNativeClasses({
  name: 'apex-classes/database',
  register(r) {
    const statics: Record<string, { params: string[]; returns: string; impl: (ctx: NativeContext, args: Value[]) => Value }[]> = {};
    for (const op of OPS) {
      const kind = RESULT[op]!;
      const one = (ctx: NativeContext, v: Value, all: boolean, options?: SaveOptions) => resultValue(ctx, kind, dml(ctx, op, v, all, options)[0]!);
      const many = (ctx: NativeContext, v: Value, all: boolean, options?: SaveOptions) => ctx.listOf(`Database.${kind}`, dml(ctx, op, v, all, options).map((res) => resultValue(ctx, kind, res)));
      statics[op] = [
        { params: ['SObject'], returns: `Database.${kind}`, impl: (ctx, [v]) => one(ctx, v ?? null, true) },
        { params: ['SObject', 'Boolean'], returns: `Database.${kind}`, impl: (ctx, [v, all]) => one(ctx, v ?? null, allOrNone(all, op)) },
        { params: ['List<SObject>'], returns: `List<Database.${kind}>`, impl: (ctx, [v]) => many(ctx, v ?? null, true) },
        { params: ['List<SObject>', 'Boolean'], returns: `List<Database.${kind}>`, impl: (ctx, [v, all]) => many(ctx, v ?? null, allOrNone(all, op)) },
        ...(op === 'delete' || op === 'upsert'
          ? []
          : [
              { params: ['SObject', 'Database.DmlOptions'], returns: `Database.${kind}`, impl: (ctx: NativeContext, [v, o]: Value[]) => { const given = dmlOptions(o); return one(ctx, v ?? null, given.allOrNone, given.options); } },
              { params: ['List<SObject>', 'Database.DmlOptions'], returns: `List<Database.${kind}>`, impl: (ctx: NativeContext, [v, o]: Value[]) => { const given = dmlOptions(o); return many(ctx, v ?? null, given.allOrNone, given.options); } },
            ]),
      ];
    }
    const countOnly = /^\s*select\s+count\(\s*\)\s+from\s/i;
    const listed = (ctx: NativeContext, q: string, binds?: Map<string, Value>): Value => {
      if (!countOnly.test(q)) return ctx.query(q, binds);
      try {
        ctx.query(q, binds && new Map([...bindNames(q).map((name): [string, Value] => [name.toLowerCase(), null]), ...binds]));
      } catch (e) {
        if (!(e instanceof ApexException && e.type === 'System.SecurityException')) throw e;
      }
      throw new ApexException('System.QueryException', 'use countQuery() for [select count()...] queries');
    };
    const counted = (ctx: NativeContext, q: string, binds?: Map<string, Value>): Value => {
      const count = ctx.query(q, binds);
      if (!countOnly.test(q)) throw new NotImplementedError('Database.countQuery of a query that is not SELECT COUNT()', ctx.loc);
      return count;
    };
    const queries = {
      query: [
        { params: ['String'], returns: 'List<SObject>', impl: (ctx: NativeContext, [q]: Value[]) => listed(ctx, queryText(q ?? null, 1)) },
        { params: ['String', 'System.AccessLevel'], returns: 'List<SObject>', impl: (ctx: NativeContext, [q, level]: Value[]) => { checkAccessLevel(ctx, level, 2); return listed(ctx, queryText(q ?? null, 1)); } },
      ],
      queryWithBinds: [
        { params: ['String', 'Map<String,Object>', 'System.AccessLevel'], returns: 'List<SObject>', impl: (ctx: NativeContext, [q, b, level]: Value[]) => { checkAccessLevel(ctx, level, 3); return listed(ctx, queryText(q ?? null, 1), bindMap(ctx, b ?? null)); } },
      ],
      countQuery: [
        { params: ['String'], returns: 'Integer', impl: (ctx: NativeContext, [q]: Value[]) => counted(ctx, queryText(q ?? null, 1)) },
        { params: ['String', 'System.AccessLevel'], returns: 'Integer', impl: (ctx: NativeContext, [q, level]: Value[]) => { checkAccessLevel(ctx, level, 2); return counted(ctx, queryText(q ?? null, 1)); } },
      ],
      countQueryWithBinds: [
        { params: ['String', 'Map<String,Object>', 'System.AccessLevel'], returns: 'Integer', impl: (ctx: NativeContext, [q, b, level]: Value[]) => { checkAccessLevel(ctx, level, 3); return counted(ctx, queryText(q ?? null, 1), bindMap(ctx, b ?? null)); } },
      ],
    };
    r.defineClass('Database', {
      namespace: 'System',
      statics: {
        ...withAccessLevels({ ...statics, ...queries }),
        setSavepoint: { params: [], returns: 'Savepoint', impl: (ctx) => ctx.newObject({ name: 'Savepoint', args: [] }, setSavepoint(orgRun(ctx), ctx.loc)) },
        releaseSavepoint: {
          params: ['Savepoint'],
          returns: 'void',
          impl: (ctx, [sp]) => {
            if (sp === null || sp === undefined) throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
            releaseSavepoint(orgRun(ctx), pointOf(sp), ctx.loc);
          },
        },
        rollback: {
          params: ['Savepoint'],
          returns: 'void',
          impl: (ctx, [sp]) => {
            if (sp === null || sp === undefined) throw nullPointer();
            rollback(orgRun(ctx), pointOf(sp), ctx.loc);
          },
        },
      },
    });
    r.defineClass('Savepoint', { namespace: 'System' });
    defineLimits(r);

    const header = (name: string, fields: Record<string, string>) =>
      r.defineClass(name, { namespace: 'Database', aliases: [`Database.DMLOptions.${name}`], fields, json: dmlOptionsJson, constructors: [{ params: [], impl: () => {} }] });
    header('DuplicateRuleHeader', { allowSave: 'Boolean', runAsCurrentUser: 'Boolean' });
    header('AssignmentRuleHeader', { assignmentRuleId: 'String', useDefaultRule: 'Boolean' });
    header('EmailHeader', { triggerAutoResponseEmail: 'Boolean', triggerOtherEmail: 'Boolean', triggerUserEmail: 'Boolean' });
    r.defineClass('DmlOptions', {
      namespace: 'Database',
      json: dmlOptionsJson,
      fields: {
        allowFieldTruncation: 'Boolean',
        optAllOrNone: 'Boolean',
        duplicateRuleHeader: 'Database.DuplicateRuleHeader',
        assignmentRuleHeader: 'Database.AssignmentRuleHeader',
        emailHeader: 'Database.EmailHeader',
        localeOptions: 'Object',
      },
      constructors: [
        {
          params: [],
          impl: (ctx, self) => {
            for (const [f, t] of [['duplicateRuleHeader', 'DuplicateRuleHeader'], ['assignmentRuleHeader', 'AssignmentRuleHeader'], ['emailHeader', 'EmailHeader']] as const) {
              self.fields.set(f, ctx.newObject({ name: `Database.${t}`, args: [] }, undefined));
            }
          },
        },
      ],
    });

    const errorsMember = (ctx: NativeContext, self: ApexObject, name: string) => {
      const res = (self.native as ResultState).result;
      const key = name.toLowerCase();
      if (key === 'id') return { type: 'Id', value: res.id === null ? null : idValue(res.id) };
      if (key === 'created' && self.type.name.toLowerCase().endsWith('upsertresult')) return { type: 'Boolean', value: boolean(!!res.created) };
      return key === 'errors' ? { type: 'List<Database.Error>', value: errorsOf(ctx, res) } : key === 'success' ? { type: 'Boolean', value: boolean(succeeded(res)) } : undefined;
    };
    r.defineClass('SaveResult', {
      namespace: 'Database',
      json: resultJson,
      copy: copySaveResult,
      memberLookup: errorsMember,
      instance: {
        ...RESULT_MEMBERS,
        toString: {
          params: [],
          returns: 'String',
          impl: (ctx: NativeContext, self: Value) => {
            const res = result(self).result;
            return string(`Database.SaveResult[getErrors=${ctx.toString(errorsOf(ctx, res))};getId=${res.id ?? 'null'};isSuccess=${succeeded(res)};]`);
          },
        },
      },
    });
    r.defineClass('UpsertResult', {
      namespace: 'Database',
      notSerializable: {},
      json: resultJson,
      memberLookup: errorsMember,
      instance: { ...RESULT_MEMBERS, isCreated: { params: [], returns: 'Boolean', impl: (_: NativeContext, self: Value) => boolean(!!result(self).result.created) } },
    });
    r.defineClass('DeleteResult', { namespace: 'Database', notSerializable: {}, json: resultJson, memberLookup: errorsMember, instance: RESULT_MEMBERS });
    r.defineClass('Error', {
      namespace: 'Database',
      notSerializable: { inSetsAndMaps: true },
      memberLookup: (ctx, self, name) => {
        const e = self.native as ReturnType<typeof rowError>;
        const key = name.toLowerCase();
        return key === 'message' ? { type: 'String', value: string(e.message) }
          : key === 'fields' ? { type: 'List<String>', value: strings(ctx, e.fields) }
          : key === 'statuscode' ? { type: 'StatusCode', value: statusCode(ctx, e.code) }
          : undefined;
      },
      instance: {
        getFields: { params: [], returns: 'List<String>', impl: (ctx: NativeContext, self: Value) => strings(ctx, rowError(self).fields) },
        getMessage: { params: [], returns: 'String', impl: (_: NativeContext, self: Value) => string(rowError(self).message) },
        getStatusCode: { params: [], returns: 'StatusCode', impl: (ctx: NativeContext, self: Value) => statusCode(ctx, rowError(self).code) },
        toString: {
          params: [],
          returns: 'String',
          impl: (ctx: NativeContext, self: Value) => {
            const e = rowError(self);
            return string(`Database.Error[getFields=${ctx.toString(strings(ctx, e.fields))};getMessage=${e.message};getStatusCode=${e.code};]`);
          },
        },
      },
    });
    r.defineClass('StatusCode', {
      namespace: 'System',
      properties: Object.fromEntries(STATUS_CODES.map((name) => [name, { type: 'StatusCode', get: (ctx: NativeContext) => statusCode(ctx, name) }])),
      instance: {
        toString: { params: [], returns: 'String', impl: (_: NativeContext, self: Value) => string(code(self)) },
        name: { params: [], returns: 'String', impl: (_: NativeContext, self: Value) => string(code(self)) },
        equals: { params: ['Object'], returns: 'Boolean', impl: (_: NativeContext, self: Value, [other]: Value[]) => boolean(other?.t === 'Ref' && other.v.type.name === 'StatusCode' && code(other) === code(self)) },
        hashCode: { params: [], returns: 'Integer', impl: (_: NativeContext, self: Value) => integer(javaHash(code(self))) },
      },
    });
  },
});

const code = (self: Value) => ((self as { v: ApexObject }).v.native as { code: string }).code;
