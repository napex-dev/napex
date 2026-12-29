// The org run of a running Apex program, held under one key from transaction to transaction, and what the run asks of the program.

import { programOf } from '@napex/apex-model/host';
import { integer, ref, string, type ApexObject, type ApexType, type NativeContext, type SObjectDescribe, type SeedRecord, type SourceLoc, type UserSettings, type Value } from '@napex/apex-model';
import { formulaHost, type FormulaHost } from '@napex/org/formulas';
import type { Querier } from '@napex/org/querying';
import { createOrgRun, settleValues, splitRun, type CacheHost, type LastRunSaw, type OrgHost, type OrgRun, type Snapshot } from '@napex/org/records';

class ApexOrgHost implements OrgHost {
  private readonly ctx: NativeContext;

  constructor(ctx: NativeContext) {
    this.ctx = ctx;
  }
  sobject(name: string): SObjectDescribe | undefined {
    return this.ctx.sobject(name);
  }
  sobjectNames(): readonly string[] {
    return this.ctx.sobjectNames();
  }
  customMetadata(type: string) {
    return programOf(this.ctx).customMetadata(type);
  }
  triggerNames(object: string): string[] {
    return programOf(this.ctx).triggersOn(object).map((t) => t.name);
  }
  orgData(): readonly SeedRecord[] {
    return programOf(this.ctx).orgData();
  }
  user(): UserSettings {
    return this.ctx.user();
  }
  idCounters(): Map<string, number> | undefined {
    return programOf(this.ctx).idCounters();
  }
  runningLive(): boolean {
    return this.ctx.runningLive();
  }
  isolatedTest(): boolean {
    return this.ctx.isolatedTest();
  }
  copy(value: Value, cached?: boolean): Value {
    return programOf(this.ctx).copy(value, cached);
  }
  textOf(value: Value): string {
    return this.ctx.toString(value);
  }
  sizeOf(list: Value): number {
    return (this.ctx.call(list, 'size', []) as { v: number }).v;
  }
  itemAt(list: Value, index: number): Value {
    return this.ctx.call(list, 'get', [integer(index)]);
  }
  listOf(type: string, records: readonly ApexObject[]): Value {
    return this.ctx.listOf(type, records.map(ref));
  }
  mapOf(type: string, records: readonly (readonly [string, ApexObject])[]): Value {
    return this.ctx.mapOf('Id', type, records.map(([id, r]) => [string(id), ref(r)]));
  }
  newObject(type: ApexType, held: unknown): Value {
    return this.ctx.newObject(type, held);
  }
  lastEventTriggerRun(): { saw?: LastRunSaw } {
    return this.ctx.classState(LAST_EVENT_TRIGGER_RUN, () => ({}));
  }
}

const LAST_EVENT_TRIGGER_RUN = { name: 'LastEventTriggerRun' };

const ORG_RUN = { name: 'OrgRun' };

export const orgRun = (ctx: NativeContext): OrgRun =>
  ctx.runState(ORG_RUN, () => createOrgRun(new ApexOrgHost(ctx)), (run, next) => run.carry(new ApexOrgHost(next)));

export function splitRecords<S extends { value: unknown }>(states: ReadonlyMap<object, S>): { records: Snapshot; rest: Map<object, S> } | undefined {
  const held = states.get(ORG_RUN);
  const taken = held && splitRun(held.value as OrgRun);
  return taken && { records: taken.records, rest: new Map(states).set(ORG_RUN, { ...held, value: taken.rest }) };
}

const programNames = (ctx: NativeContext) => ({
  customLabel: (name: string) => programOf(ctx).customLabel(name),
  orgDomain: () => ctx.orgDomain(),
});

export const formulaHostOf = (ctx: NativeContext): FormulaHost => formulaHost(orgRun(ctx), { loc: ctx.loc, ...programNames(ctx) });

export const querierOf = (ctx: NativeContext): Querier => ({
  loc: ctx.loc,
  classSharing: () => ctx.classSharing(),
  callerApiVersion: () => ctx.callerApiVersion(),
  equals: (a, b) => ctx.equals(a, b),
  ...programNames(ctx),
});

export const cacheHost = (ctx: NativeContext): CacheHost => ({
  run: orgRun(ctx),
  get loc(): SourceLoc {
    return ctx.loc;
  },
  partitions: () => programOf(ctx).cachePartitions(),
  adopt: (value, types) => programOf(ctx).adopt(value, types),
});

export const settleCache = (ctx: NativeContext): string[] => settleValues(cacheHost(ctx));
