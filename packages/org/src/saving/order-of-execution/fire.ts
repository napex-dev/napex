// Order of execution: running an object's Apex triggers for one event, with the context Trigger.new and the rest read (docs/explanation/design/saves.md).

import type { OrgRun } from '../../records/index.ts';
import type { SaveHost } from '../save-host.ts';
import { NotImplementedError, type ApexObject, type SObjectDescribe } from '@napex/apex-model';
import { fillFormulas } from '../../formulas/index.ts';
import { idOf, sobject } from './rows.ts';
import { runTriggerEvent } from './trigger-event.ts';
import type { RowError, TriggerOp } from './types.ts';

const EVENT_NAME: Record<TriggerOp, string> = { insert: 'Insert', update: 'Update', delete: 'Delete', undelete: 'Undelete' };

export function fire(host: SaveHost, d: SObjectDescribe, op: TriggerOp, before: boolean, news: ApexObject[] | null, olds: ApexObject[] | null): RowError | null {
  const triggers = host.triggers.on(d.name, `${before ? 'before' : 'after'} ${op}`);
  if (!triggers.length) return null;
  const tooDeep = refuseTooDeep(host.run, triggers[0]!.name);
  if (tooDeep) return tooDeep;
  for (const rec of [...(news ?? []), ...(olds ?? [])]) fillFormulas(host.formulas, sobject(rec), true);
  const ids = (records: ApexObject[] | null) => records && records.map((r) => idOf(r)!);
  const written = op === 'update' ? ids(news) : null;
  if (written && new Set(written).size < written.length) throw new NotImplementedError(`triggers of a statement that writes one ${d.name} twice`, host.loc);
  const fired = { object: d.name, op, before, news, olds, newIds: before && op === 'insert' ? null : ids(news), oldIds: ids(olds) };
  const failure = runTriggerEvent(host.run, triggers, fired, 'stop');
  if (!failure) return null;
  if (typeof failure.chain === 'object') return { ...failure.chain, chain: failure.chain };
  const message = `${failure.trigger}: execution of ${before ? 'Before' : 'After'}${EVENT_NAME[op]}\n\ncaused by: ${failure.message}\n\n${failure.stackTrace}`;
  const refusal: RowError = { code: 'CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY', message, fields: [] };
  return failure.chain === 'depth' ? { ...refusal, chain: { ...refusal } } : refusal;
}

export function selfReferenceRefusal({ saves }: OrgRun, id: string, verb: 'update' | 'delete'): RowError | null {
  const running = saves.triggers.find((c) => c.before && (c.op === 'update' || (c.op === 'delete' && verb === 'delete')) && c.ids.has(id));
  if (!running) return null;
  return { code: 'SELF_REFERENCE_FROM_TRIGGER', message: `Object (id = ${id.slice(0, 15)}) is currently in trigger ${running.trigger}, therefore it cannot recursively ${verb} itself`, fields: [] };
}

const MAX_TRIGGER_DEPTH = 16;

function refuseTooDeep({ saves }: OrgRun, trigger: string): RowError | null {
  const running = saves.triggers;
  if (running.length < MAX_TRIGGER_DEPTH) return null;
  const lines = running.map((c) => `${c.object.replace(/__c$/i, '')} trigger event ${c.before ? 'Before' : 'After'}${EVENT_NAME[c.op]}`);
  return { code: 'CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY', message: `${trigger}: maximum trigger depth exceeded\n${lines.join('\n')}`, fields: [], chain: 'depth' };
}

export function addedErrors(rec: ApexObject | undefined, op: TriggerOp): RowError[] | null {
  const errors = rec ? sobject(rec).errors : undefined;
  if (!errors?.length) return null;
  const sharedFields = op === 'delete' || op === 'undelete' ? errors[0]!.fields : undefined;
  return errors.map((e) => ({ code: 'FIELD_CUSTOM_VALIDATION_EXCEPTION', message: e.message, fields: sharedFields ?? e.fields, added: true }));
}

export const severalAdded = (errors: readonly RowError[]): boolean => errors.length > 1 && !!errors[0]!.added;

export const underFirstFields = (errors: RowError[]): RowError[] => (severalAdded(errors) ? errors.map((e) => ({ ...e, fields: errors[0]!.fields })) : errors);
