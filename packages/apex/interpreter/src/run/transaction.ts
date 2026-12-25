// Interpreter: one transaction of a live org (docs/explanation/design/preview.md): the run states carried in, an @AuraEnabled method found and called, and the async jobs it queued, each to run as a transaction of its own.

import { ApexException, type ApexType, type NativeContext, type Query, type QueuedWork, type Value } from '@napex/apex-model';
import { invoke } from '../calls/frames.ts';
import { ended, seedStates, withLoc } from '../host/entry.ts';
import { testFailure } from './exceptions.ts';
import { ready } from '../calls/members.ts';
import type { CarriedStates, DebugLine, Run } from './run.ts';
import { queryOf } from '../database/soql.ts';
import { apexType } from '../types/typing.ts';

export type { CarriedStates } from './run.ts';

export interface CommittedRun {
  states?: CarriedStates;
  readonly ids: Map<string, number>;
  committed(tx: Transaction): void;
}

interface AuraMethod {
  name: string;
  params: { name: string; type: ApexType }[];
  cacheable: boolean;
  invoke(args: Value[]): Value;
}

export interface QueuedJob {
  name: string;
  begin(states: CarriedStates | undefined): { transaction: Transaction; run(): void; failed?(): void };
}

export interface Transaction {
  readonly ctx: NativeContext;
  readonly debug: readonly DebugLine[];
  auraMethod(className: string, method: string, args: readonly string[]): AuraMethod | { problem: string; file?: string; line?: number };
  stackTrace(err: ApexException): string;
  parseQuery(soql: string, binds: Map<string, Value>): Query;
  states(): CarriedStates;
  takeJobs(): QueuedJob[];
}

export function transaction(rt: Run, states: CarriedStates | undefined): Transaction {
  if (states) seedStates(rt, states);
  const raised = new WeakMap<object, string>();
  const jobOf = (job: QueuedWork): QueuedJob => ({
    name: job.name,
    begin(committed) {
      rt.beginTransaction(job.loc);
      if (committed) seedStates(rt, committed);
      const { failed } = job;
      return {
        transaction: api,
        ...(failed && { failed: () => failed(rt.context(job.loc), raised.get(job)) }),
        run() {
          try {
            rt.onOwnStack(job.loc, () => job.run(rt.context(job.loc)));
          } catch (err) {
            if (err instanceof ApexException) raised.set(job, err.message);
            throw err;
          }
        },
      };
    },
  });
  const api: Transaction = {
    get ctx() {
      return rt.context(rt.here);
    },
    debug: rt.debugLog,
    auraMethod(className, method, args) {
      const cls = rt.program.classes.get(className.toLowerCase());
      if (!cls) return { problem: `no class ${className}` };
      const declared = cls.methods.get(method.toLowerCase()) ?? [];
      const enabled = declared.filter((m) => m.annotations.some((a) => a.name.toLowerCase() === 'auraenabled'));
      const fits = enabled.filter((m) => m.params.length === args.length && m.params.every((p) => args.includes(p.name)));
      const m = enabled.length > 1 ? (fits.length === 1 ? fits[0] : undefined) : enabled[0];
      if (enabled.length > 1 && !m) {
        return { problem: `${cls.name}.${enabled[0]!.name} is overloaded and ${fits.length ? 'more than one overload has' : 'no overload has'} exactly the arguments passed (${args.join(', ') || 'none'})`, file: cls.decl.loc.file, line: enabled[0]!.loc.line };
      }
      const file = cls.decl.loc.file;
      if (!m) return declared[0] ? { problem: `${cls.name}.${declared[0].name} is not @AuraEnabled`, file, line: declared[0].loc.line } : { problem: `class ${cls.name} has no method ${method}`, file };
      const at = { file, line: m.loc.line };
      const name = `${cls.name}.${m.name}`;
      if (enabled.length > 1) rt.warn?.(`${name} is an overload of an @AuraEnabled method, chosen by the argument names passed; which one the org calls is not recorded`);
      if (!m.modifiers.includes('static')) return { problem: `${name} is not static`, ...at };
      if (!m.modifiers.includes('public') && !m.modifiers.includes('global')) return { problem: `${name} is neither public nor global`, ...at };
      const annotation = m.annotations.find((a) => a.name.toLowerCase() === 'auraenabled')!;
      return {
        name,
        params: m.params.map((p) => ({ name: p.name, type: apexType(rt.program, p.type, cls) })),
        cacheable: annotation.params.cacheable?.toLowerCase() === 'true',
        invoke: (args) => {
          rt.at(m.loc);
          return withLoc(rt, m.loc, () => invoke(rt, m, args, ready(rt, cls)));
        },
      };
    },
    stackTrace: (err) => testFailure(rt, err).stackTrace,
    parseQuery: (soql, binds) => queryOf(rt, soql, rt.here, binds),
    states: () => rt.carriedStates(),
    takeJobs: () => ended(rt, 'live').map(jobOf),
  };
  return api;
}
