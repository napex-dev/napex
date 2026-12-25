// A component's call of an `@AuraEnabled` method, inside its transaction.

import { ApexException, NotImplementedError, type Value } from '@napex/apex-model';
import type { Transaction } from '@napex/apex-interpreter';
import { fromAuraJson, toAuraJson } from '@napex/apex-classes';
import { orgRun } from '@napex/apex-classes/apex-host';
import { accessView, classEntry } from '@napex/org/access';
import { forbidDml } from '@napex/org/records';
import type { ApexCall } from './live-org.ts';
import type { Answer } from './live-transactions.ts';
import type { OpenedProject } from '../open/index.ts';

export function classNamed(project: OpenedProject, written: string): string | undefined {
  const [first, ...rest] = written.split('.');
  const className = !project.classes.has(written.toLowerCase()) && rest.length && first!.toLowerCase() === project.namespace?.toLowerCase() ? rest.join('.') : written;
  return project.classes.has(className.toLowerCase()) ? className : undefined;
}

export function answerCall(tx: Transaction, className: string, call: ApexCall, warn: (message: string) => void): Answer {
  const method = tx.auraMethod(className, call.method, Object.keys(call.args));
  if ('problem' in method) {
    const { problem, ...where } = method;
    return { outcome: { kind: 'problem', message: problem, ...where }, keep: false };
  }
  if (call.wire && !method.cacheable) return { outcome: { kind: 'problem', message: `${method.name} is called with @wire, which the org allows only for @AuraEnabled(cacheable=true)` }, keep: false };
  const entry = classEntry(accessView(orgRun(tx.ctx), tx.ctx), className);
  for (const warning of entry.warnings) warn(warning);
  if (entry.refused) return { outcome: { kind: 'error', error: { status: 500, statusText: 'Server Error', ok: false, headers: {}, body: { message: entry.refused } } }, keep: false };
  if (method.cacheable) forbidDml(orgRun(tx.ctx));

  for (const given of Object.keys(call.args)) {
    if (method.params.some((p) => p.name === given)) continue;
    if (method.params.some((p) => p.name.toLowerCase() === given.toLowerCase())) throw new NotImplementedError(`whether the org matches the argument '${given}' to a parameter spelled in another case`);
    warn(`${method.name} has no parameter '${given}'; the argument is left out`);
  }
  const args = method.params.map((p): Value => {
    try {
      return fromAuraJson(tx.ctx, call.args[p.name], p.type, p.name);
    } catch (err) {
      if (!(err instanceof ApexException)) throw err;
      throw new NotImplementedError(`what the org answers when the argument '${p.name}' cannot be read (${err.message})`);
    }
  });
  const value = toAuraJson(tx.ctx, method.invoke(args));
  return { outcome: { kind: 'result', value }, keep: true, ...(method.cacheable && { refuseJobs: 'an async job queued by a cacheable=true method' }) };
}
