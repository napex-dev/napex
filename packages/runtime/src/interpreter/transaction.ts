// Interpreter: one transaction of a live org (docs/explanation/design/preview.md): the run states carried in, an @AuraEnabled method found and called, and the async jobs it queued, each to run as a transaction of its own.

import { ApexException, type ApexType, type NativeContext, type Value } from '@napex/plugin-api';
import { Interpreter, type DebugLine } from '../interpreter.ts';
import { invoke, callStack } from './calls.ts';
import { nativeContext } from './context.ts';
import { ready } from './objects.ts';
import { apexType } from './typing.ts';

/** The states one transaction leaves for the next: the org's records, for one. Opaque to a host. */
export type CarriedStates = ReturnType<Interpreter['carriedStates']>;

/** A static @AuraEnabled method. */
export interface AuraMethod {
  /** `Class.method` as declared. */
  name: string;
  params: { name: string; type: ApexType }[];
  cacheable: boolean;
  invoke(args: Value[]): Value;
}

/** An async job a committed transaction queued. */
export interface QueuedJob {
  /** `InvoiceQueueable (Queueable)`. */
  name: string;
  /**
   * Starts the job's transaction over what is committed now: fresh statics, limits and run states, but the carried ones.
   * `run` runs the job in it. A job's transaction ends before the next one starts.
   */
  begin(states: CarriedStates | undefined): { transaction: Transaction; run(): void; failed?(): void };
}

export interface Transaction {
  /** What the host reads and builds values with. */
  readonly ctx: NativeContext;
  /** The debug lines so far. */
  readonly debug: readonly DebugLine[];
  /** Why the method cannot be called, as text, or the method. `args`, the names passed, choose between overloads. */
  auraMethod(className: string, method: string, args: readonly string[]): AuraMethod | { problem: string; file?: string; line?: number };
  /** The stack trace of an uncaught exception, innermost frame first. */
  stackTrace(err: ApexException): string;
  /** The states to carry on. Ask after the transaction succeeded: not asking is the rollback. */
  states(): CarriedStates;
  /** The jobs queued and not yet taken. */
  takeJobs(): QueuedJob[];
}

const KIND = { future: 'future', queueable: 'Queueable', batch: 'Batchable', scheduled: 'Schedulable' } as const;

export function transaction(rt: Interpreter, states: CarriedStates | undefined): Transaction {
  const baseDepth = rt.depth;
  if (states) rt.seedStates(states);
  const jobOf = (job: Interpreter['jobs'][number]): QueuedJob => ({
    name: `${job.name ?? 'job'} (${KIND[job.kind]})`,
    begin(committed) {
      // The same interpreter, so what the job closed over stays valid. Enum constants are kept: a job's copy holds them.
      rt.staticStore.clear();
      rt.readied.clear();
      rt.runStates.clear();
      rt.debugLog.length = 0;
      rt.jobs.length = 0;
      rt.frames.length = 0;
      rt.depth = baseDepth;
      rt.asyncKind = job.kind;
      rt.here = job.loc;
      if (committed) rt.seedStates(committed);
      const { failed } = job;
      return {
        transaction: api,
        ...(failed && { failed: () => failed(nativeContext(rt, job.loc)) }),
        run() {
          try {
            job.run(nativeContext(rt, job.loc));
          } catch (err) {
            // Raised outside any Apex frame of the job: "External entry point" (Interpreter.runQueuedJobs).
            if (err instanceof ApexException && !err.object && !rt.raisedStacks.has(err)) rt.raisedStacks.set(err, callStack(rt));
            throw err;
          }
        },
      };
    },
  });
  const api: Transaction = {
    get ctx() {
      return nativeContext(rt, rt.here);
    },
    debug: rt.debugLog,
    auraMethod(className, method, args) {
      const cls = rt.classes.get(className.toLowerCase());
      if (!cls) return { problem: `no class ${className}` };
      const declared = cls.methods.get(method.toLowerCase()) ?? [];
      const enabled = declared.filter((m) => m.annotations.some((a) => a.name.toLowerCase() === 'auraenabled'));
      // Packages ship overloads: the one whose parameters are exactly the names passed, if there is one such.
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
        params: m.params.map((p) => ({ name: p.name, type: apexType(rt, p.type, cls) })),
        cacheable: annotation.params.cacheable?.toLowerCase() === 'true',
        invoke: (args) => {
          rt.here = m.loc;
          return rt.withLoc(m.loc, () => invoke(rt, m, args, ready(rt, cls)));
        },
      };
    },
    stackTrace: (err) => rt.testFailure(err).stackTrace,
    states: () => rt.carriedStates(),
    takeJobs: () => rt.jobs.splice(0).map(jobOf),
  };
  return api;
}
