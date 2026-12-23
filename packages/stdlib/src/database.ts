// DML against the run's in-memory org (docs/explanation/design/data.md, cases dml/*): insert,
// update, upsert and delete, as statements and as Database methods, with
// savepoints. The records a run inserts live in its run state, so every
// anonymous script starts with an empty org, as a test method does. The save itself is the order of execution (order-of-execution/).

import { markSavepoint, rollbackCallouts } from './callouts.ts';
import { STATUS_CODES } from './status-codes.ts';
import { countDml, defineLimits } from './limits.ts';
import {
  ApexException,
  NotImplementedError,
  boolean,
  definePlugin,
  nullPointer,
  sobjectOf,
  string,
  type ApexObject,
  type NativeContext,
  type Value,
} from '@napex/plugin-api';
import { checkAccessLevel, withAccessLevels } from './access-level.ts';
import { dmlOptionsOf } from './dml-options.ts';
import { saveChecked } from './save-access.ts';
import type { RowResult, SaveOptions, Verb } from './order-of-execution/index.ts';
import { errorsOf, listOf, queryText, bindMap, resultValue, result, rowError, statusCode, strings, succeeded, type ResultState } from './database-results.ts';

import { orgStore, type Mark } from './org-store.ts';

/** Reads the records of a call's argument and saves them: the verb is all a caller names (docs/explanation/design/saves.md). */
export function dml(ctx: NativeContext, op: Verb, value: Value, allOrNone: boolean, options?: SaveOptions): RowResult[] {
  return saveChecked(ctx, { verb: op, rows: recordsOf(value), allOrNone, options });
}

export function recordsOf(value: Value): ApexObject[] {
  if (value === null) throw nullPointer();
  if (value.t !== 'Ref') throw new Error(`DML on a ${value.t}`);
  if (sobjectOf(value.v)) return [value.v];
  const items = (value.v.native as { items?: Value[] } | undefined)?.items;
  if (!Array.isArray(items)) throw new NotImplementedError(`DML on a ${value.v.type.name}`);
  return items.map((v, i) => {
    if (v === null) throw new ApexException('System.ListException', `DML statement found null SObject at position ${i}`);
    if (v.t !== 'Ref' || !sobjectOf(v.v)) throw new NotImplementedError('DML on a list with an element that is no SObject');
    return v.v;
  });
}

// ---------- Savepoints ----------

interface SavepointState {
  /** Whether DML was pending when it was set. */
  pendingDml: boolean;
  /** The job queue's mark: Queueables enqueued since are undone by the rollback (case tests/Tst_AsyncIsolation). */
  jobMark: number;
  mark: Mark;
}

/** The verbs that are Database methods taking the overloads below; an undelete has its own (undelete.ts), merge is not built. */
export const OPS: Verb[] = ['insert', 'update', 'upsert', 'delete'];
/** The result class of each of them. */
export const RESULT: Partial<Record<Verb, ResultState['kind']>> = { insert: 'SaveResult', update: 'SaveResult', upsert: 'UpsertResult', delete: 'DeleteResult' };

export const databasePlugin = definePlugin({
  name: 'stdlib/database',
  register(r) {
    const statics: Record<string, { params: string[]; returns: string; impl: (ctx: NativeContext, args: Value[]) => Value }[]> = {};
    for (const op of OPS) {
      const kind = RESULT[op]!;
      const one = (ctx: NativeContext, v: Value, all: boolean, options?: SaveOptions) => resultValue(ctx, kind, dml(ctx, op, v, all, options)[0]!);
      const many = (ctx: NativeContext, v: Value, all: boolean, options?: SaveOptions) => listOf(ctx, `Database.${kind}`, dml(ctx, op, v, all, options).map((res) => resultValue(ctx, kind, res)));
      const flag = (v: Value | undefined) => v?.t === 'Boolean' ? v.v : true;
      statics[op] = [
        { params: ['SObject'], returns: `Database.${kind}`, impl: (ctx, [v]) => one(ctx, v ?? null, true) },
        { params: ['SObject', 'Boolean'], returns: `Database.${kind}`, impl: (ctx, [v, all]) => one(ctx, v ?? null, flag(all)) },
        { params: ['List<SObject>'], returns: `List<Database.${kind}>`, impl: (ctx, [v]) => many(ctx, v ?? null, true) },
        { params: ['List<SObject>', 'Boolean'], returns: `List<Database.${kind}>`, impl: (ctx, [v, all]) => many(ctx, v ?? null, flag(all)) },
        ...(op === 'delete'
          ? []
          : [
              // Options: optAllOrNone, and DuplicateRuleHeader.allowSave (dml-options.ts); optAllOrNone left null is not all or none (case dml/032).
              { params: ['SObject', 'Database.DmlOptions'], returns: `Database.${kind}`, impl: (ctx: NativeContext, [v, o]: Value[]) => { const given = dmlOptions(o); return one(ctx, v ?? null, given.allOrNone, given.options); } },
              { params: ['List<SObject>', 'Database.DmlOptions'], returns: `List<Database.${kind}>`, impl: (ctx: NativeContext, [v, o]: Value[]) => { const given = dmlOptions(o); return many(ctx, v ?? null, given.allOrNone, given.options); } },
            ]),
      ];
    }
    // Database.query and its kin (cases soql/040-047). The AccessLevel is checked and ignored (access-level.ts).
    const counted = (ctx: NativeContext, q: string, binds?: Map<string, Value>): Value => {
      if (!/^\s*select\s+count\(\s*\)\s+from\s/i.test(q)) throw new NotImplementedError('Database.countQuery of a query that is not SELECT COUNT()', ctx.loc);
      return ctx.query(q, binds);
    };
    const queries = {
      query: [
        { params: ['String'], returns: 'List<SObject>', impl: (ctx: NativeContext, [q]: Value[]) => ctx.query(queryText(q ?? null, 1)) },
        { params: ['String', 'System.AccessLevel'], returns: 'List<SObject>', impl: (ctx: NativeContext, [q, level]: Value[]) => { checkAccessLevel(ctx, level, 2); return ctx.query(queryText(q ?? null, 1)); } },
      ],
      queryWithBinds: [
        { params: ['String', 'Map<String,Object>', 'System.AccessLevel'], returns: 'List<SObject>', impl: (ctx: NativeContext, [q, b, level]: Value[]) => { checkAccessLevel(ctx, level, 3); return ctx.query(queryText(q ?? null, 1), bindMap(ctx, b ?? null)); } },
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
        setSavepoint: {
          params: [],
          returns: 'Savepoint',
          impl: (ctx) => {
            countDml(ctx, 0, true);
            const pendingDml = markSavepoint(ctx);
            const store = orgStore(ctx);
            const state: SavepointState = { pendingDml, jobMark: ctx.jobMark(), mark: store.records.mark() };
            store.savepoints.push(state.mark);
            return ctx.newObject({ name: 'Savepoint', args: [] }, state);
          },
        },
        // Releasing a savepoint also releases those set after it; rolling back to any of them is then a TypeException (cases dml/035-040).
        releaseSavepoint: {
          params: ['Savepoint'],
          returns: 'void',
          impl: (ctx, [sp]) => {
            if (sp === null || sp === undefined) throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
            const store = orgStore(ctx);
            const state = (sp as { v: ApexObject }).v.native as SavepointState;
            const at = store.savepoints.indexOf(state.mark);
            if (at < 0) throw new ApexException('System.TypeException', 'Savepoint does not exist in this context');
            // Releasing is a DML statement of no rows, as setting and rolling back are (case dml/266).
            countDml(ctx, 0, true);
            store.savepoints.length = at;
          },
        },
        // Rolling back drops the savepoints set after this one (case dml/028).
        rollback: {
          params: ['Savepoint'],
          returns: 'void',
          impl: (ctx, [sp]) => {
            if (sp === null || sp === undefined) throw nullPointer();
            const store = orgStore(ctx);
            const state = (sp as { v: ApexObject }).v.native as SavepointState;
            const at = store.savepoints.indexOf(state.mark);
            if (at < 0) throw new ApexException('System.TypeException', 'Savepoint does not exist in this context');
            countDml(ctx, 0, true);
            // The org drops a Queueable enqueued after the savepoint: it never runs and has no AsyncApexJob row. A @future call still runs
            // (case tests/Tst_JobsOfRefusedDml). Other kinds are not recorded.
            const other = ctx.queuedJobsSince(state.jobMark).find((k) => k !== 'queueable' && k !== 'future');
            if (other) throw new NotImplementedError(`Database.rollback after a ${other} job was queued`, ctx.loc);
            ctx.dropJobsSince(state.jobMark, 'queueable');
            store.records.rollback(state.mark);
            store.savepoints.length = at + 1;
            rollbackCallouts(ctx, state.pendingDml);
          },
        },
      },
    });
    r.defineClass('Savepoint', { namespace: 'System' });
    defineLimits(r);

    // Database.DmlOptions and its headers (cases dml/031-033). Only optAllOrNone changes what DML does.
    const header = (name: string, fields: Record<string, string>) =>
      r.defineClass(name, { namespace: 'Database', fields, constructors: [{ params: [], impl: () => {} }] });
    header('DuplicateRuleHeader', { allowSave: 'Boolean', runAsCurrentUser: 'Boolean' });
    header('AssignmentRuleHeader', { assignmentRuleId: 'String', useDefaultRule: 'Boolean' });
    header('EmailHeader', { triggerAutoResponseEmail: 'Boolean', triggerOtherEmail: 'Boolean', triggerUserEmail: 'Boolean' });
    r.defineClass('DmlOptions', {
      namespace: 'Database',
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

    // `Database.SaveResult[getErrors=();getId=001...;isSuccess=true;]` (case dml/012).
    const common = {
      getId: { params: [], returns: 'Id', impl: (_: NativeContext, self: Value) => { const id = result(self).result.id; return id === null ? null : string(id); } },
      isSuccess: { params: [], returns: 'Boolean', impl: (_: NativeContext, self: Value) => boolean(succeeded(result(self).result)) },
      getErrors: { params: [], returns: 'List<Database.Error>', impl: (ctx: NativeContext, self: Value) => errorsOf(ctx, result(self).result) },
    };
    // `result.errors`, `.success`, `.id` and an upsert's `.created` read as the getters do (cases dml/332, dml/314, describe/203).
    const errorsMember = (ctx: NativeContext, self: ApexObject, name: string) => {
      const res = (self.native as ResultState).result;
      const key = name.toLowerCase();
      if (key === 'id') return { type: 'Id', value: res.id === null ? null : string(res.id) };
      if (key === 'created' && self.type.name.toLowerCase().endsWith('upsertresult')) return { type: 'Boolean', value: boolean(!!res.created) };
      return key === 'errors' ? { type: 'List<Database.Error>', value: errorsOf(ctx, res) } : key === 'success' ? { type: 'Boolean', value: boolean(succeeded(res)) } : undefined;
    };
    r.defineClass('SaveResult', {
      namespace: 'Database',
      memberLookup: errorsMember,
      instance: {
        ...common,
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
      memberLookup: errorsMember,
      instance: { ...common, isCreated: { params: [], returns: 'Boolean', impl: (_: NativeContext, self: Value) => boolean(!!result(self).result.created) } },
    });
    r.defineClass('DeleteResult', { namespace: 'Database', memberLookup: errorsMember, instance: common });
    r.defineClass('Error', {
      namespace: 'Database',
      // `error.message`, `.fields` and `.statusCode` read as the getters do (case dml/314).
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
        // `Database.Error[getFields=(Name);getMessage=...;getStatusCode=REQUIRED_FIELD_MISSING;]` (case dml/012).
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
        hashCode: { params: [], returns: 'Integer', impl: (_: NativeContext, self: Value) => ({ t: 'Integer', v: [...code(self)].reduce((h, c) => (Math.imul(31, h) + c.charCodeAt(0)) | 0, 0) }) },
      },
    });
  },
});

/** What a Database.DmlOptions gives a save: whether it is all or none (only when optAllOrNone is true, case dml/032) and the options a save check reads. */
export function dmlOptions(options: Value | undefined): { allOrNone: boolean; options: SaveOptions } {
  if (options === null || options === undefined) throw new ApexException('System.NullPointerException', 'Argument 2 cannot be null');
  const flag = (options as { v: ApexObject }).v.fields.get('optAllOrNone');
  return { allOrNone: flag?.t === 'Boolean' && flag.v, options: dmlOptionsOf(options) };
}

const code = (self: Value) => ((self as { v: ApexObject }).v.native as { code: string }).code;
