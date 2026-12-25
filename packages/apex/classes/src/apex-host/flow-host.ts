// The Flow runner's host as a running Apex program fills it: what an interview saves, queries, evaluates and reads through it.

import { nullPointer } from '@napex/apex-model';
import { programOf } from '@napex/apex-model/host';
import type { ApexObject, FlowFormula, NativeContext, Query, Value} from '@napex/apex-model';
import { evaluateFlowFormula, flowClock, userRoleField } from '@napex/org/formulas';
import { runningTimeZone } from '@napex/org/records';
import { formulaHostOf, orgRun, querierOf } from './apex-org-run.ts';
import { queryMany } from '@napex/org/querying';
import { save, type Verb } from '@napex/org/saving';
import { saveHost } from './apex-save-host.ts';

export function entriesOf(ctx: NativeContext, map: Value): [Value, Value][] {
  const entries = ctx.entries(map);
  if (!entries) throw nullPointer();
  return entries;
}

export const flowHost = (ctx: NativeContext) => ({
  get loc() {
    return ctx.loc;
  },
  get census() {
    return programOf(ctx).census;
  },
  save: (verb: Verb, rows: ApexObject[]) => void save(saveHost(ctx), { verb, rows, allOrNone: true, refusalStops: true }),
  queryMany: (queries: readonly Query[]) => queryMany(orgRun(ctx), querierOf(ctx), queries),
  hasOrgWideAddress: (address: Value) => ctx.items(ctx.query('SELECT Id FROM OrgWideEmailAddress WHERE Address = :address', new Map([['address', address]])))!.length > 0,
  evaluateFormula: (formula: FlowFormula) => evaluateFlowFormula(formulaHostOf(ctx), formula),
  clock: () => flowClock({ timeZone: runningTimeZone(orgRun(ctx), ctx.loc) }),
  userRoleField: (field: string) => userRoleField(formulaHostOf(ctx), field),
  sobject: (name: string) => ctx.sobject(name),
  customLabel: (name: string) => programOf(ctx).customLabel(name),
  invocable: (className: string) => programOf(ctx).invocable(className),
  renderEmailTemplate: (templateId: string, whoId: string | null, whatId: string | null) => programOf(ctx).renderEmailTemplate(templateId, whoId, whatId),
  listOf: (object: string, rows: ApexObject[]) => orgRun(ctx).host.listOf(object, rows),
  textList: (items: Value[]) => ctx.listOf('String', items),
  entriesOf: (map: Value) => entriesOf(ctx, map),
  textOf: (value: Value) => ctx.toString(value),
  equals: (a: Value, b: Value) => ctx.equals(a, b),
  warn: (message: string) => ctx.warn(message),
  runningTest: () => ctx.runningTest(),
});
