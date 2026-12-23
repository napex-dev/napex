// What a component asks of a live org in one transaction: a call of an `@AuraEnabled` method, or a UI API request.

import { ApexException, NotImplementedError, type Value } from '@napex/plugin-api';
import type { QueuedJob, Runtime, Transaction } from '@napex/runtime';
import { classEntry, forbidDml, fromAuraJson, toAuraJson, unrunEvents } from '@napex/stdlib';
import type { ApexCall, CallOutcome, Json, UiCall } from './live-org.ts';
import type { ChosenUser } from './live-user.ts';
import type { Loaded } from './live.ts';
import { UI_ADAPTERS } from './ui-api/index.ts';
import { projectLayouts } from './ui-api/layouts.ts';
import { answerUi } from './ui-api/request.ts';

/** What a request needs of the org that runs it. */
export interface CallHost {
  warn(message: string): void;
  /** With the triggers of the project and what they and the class reach. */
  runtimeFor(at: Loaded, className: string): Runtime;
  /** A runtime with no code, for reading. */
  bare(at: Loaded): Runtime;
  chosen(at: Loaded): ChosenUser | { refused: string } | undefined;
  /** A transaction over what is committed, as the user, its callouts answered by the chosen mock. */
  begin(at: Loaded, runtime: Runtime, user: ChosenUser | undefined, use: (tx: Transaction) => Transaction): Transaction;
  /** Keeps what the transaction did. */
  commit(tx: Transaction): void;
  queued(jobs: readonly QueuedJob[]): void;
}

const refusedUser = (refused: string): CallOutcome => ({ kind: 'problem', message: `the chosen user cannot be used (${refused}): choose another` });

/** The project's name of the class a component names, its own namespace left out; undefined when it has no such class. */
export function classNamed(at: Loaded, written: string): string | undefined {
  const [first, ...rest] = written.split('.');
  const className = !at.project.classes.has(written.toLowerCase()) && at.namespace && rest.length && first!.toLowerCase() === at.namespace ? rest.join('.') : written;
  return at.project.classes.has(className.toLowerCase()) ? className : undefined;
}

export function callIn(host: CallHost, at: Loaded, call: ApexCall, use: (tx: Transaction) => Transaction): CallOutcome {
  const className = classNamed(at, call.className);
  if (!className) return { kind: 'problem', message: `no class ${call.className} in the project` };
  const runtime = host.runtimeFor(at, className);
  const compile = runtime.compileProblem();
  if (compile) return { kind: 'problem', ...compile };

  const user = host.chosen(at);
  if (user && 'refused' in user) return refusedUser(user.refused);
  const tx = host.begin(at, runtime, user, use);
  const method = tx.auraMethod(className, call.method, Object.keys(call.args));
  if ('problem' in method) {
    const { problem, ...where } = method;
    return { kind: 'problem', message: problem, ...where };
  }
  if (call.wire && !method.cacheable) return { kind: 'problem', message: `${method.name} is called with @wire, which the org allows only for @AuraEnabled(cacheable=true)` };
  const entry = classEntry(tx.ctx, className);
  for (const warning of entry.warnings) host.warn(warning);
  if (entry.refused) return { kind: 'error', error: { status: 500, statusText: 'Server Error', ok: false, headers: {}, body: { message: entry.refused } } };
  if (method.cacheable) forbidDml(tx.ctx);

  for (const given of Object.keys(call.args)) {
    if (method.params.some((p) => p.name === given)) continue;
    if (method.params.some((p) => p.name.toLowerCase() === given.toLowerCase())) throw new NotImplementedError(`whether the org matches the argument '${given}' to a parameter spelled in another case`);
    host.warn(`${method.name} has no parameter '${given}'; the argument is left out`);
  }
  const args = method.params.map((p): Value => {
    try {
      return fromAuraJson(tx.ctx, call.args[p.name], p.type, p.name);
    } catch (err) {
      if (!(err instanceof ApexException)) throw err;
      throw new NotImplementedError(`what the org answers when the argument '${p.name}' cannot be read (${err.message})`);
    }
  });
  const value: Json = toAuraJson(tx.ctx, method.invoke(args));
  const jobs = tx.takeJobs();
  if (method.cacheable && jobs.length) throw new NotImplementedError('an async job queued by a cacheable=true method');
  for (const warning of unrunEvents(tx.ctx)) host.warn(warning);
  host.commit(tx);
  host.queued(jobs);
  return { kind: 'result', value };
}

/** A UI API request: reads run bare and keep nothing; a write runs with the triggers and is committed only when it saved. */
export function uiIn(host: CallHost, at: Loaded, request: UiCall, use: (tx: Transaction) => Transaction): CallOutcome {
  const adapter = UI_ADAPTERS[request.adapter];
  if (!adapter) return { kind: 'gap', message: `${request.adapter} is not supported in preview` };
  // Any name makes the runtime reach the triggers, which a save may run.
  const runtime = adapter.writes ? host.runtimeFor(at, 'Object') : host.bare(at);
  const compile = runtime.compileProblem();
  if (compile) return { kind: 'problem', ...compile };
  const user = host.chosen(at);
  if (user && 'refused' in user) return refusedUser(user.refused);
  const tx = host.begin(at, runtime, user, use);
  const { outcome, keep } = answerUi(tx.ctx, adapter, request, (at.layouts ??= projectLayouts(at.project)), host.warn);
  if (keep) {
    for (const warning of unrunEvents(tx.ctx)) host.warn(warning);
    const jobs = tx.takeJobs();
    host.commit(tx);
    host.queued(jobs);
  }
  return outcome;
}
