// The Flow runner's host as a running Apex program fills it: what an interview saves, queries, evaluates and reads through it.

import { ApexException, NotImplementedError, nullPointer, passTime, string } from '@napex/apex-model';
import { programOf } from '@napex/apex-model/host';
import type { ApexObject, FlowFormula, LeavesOut, LoggedEmail, NativeContext, Query, Value} from '@napex/apex-model';
import { evaluateFlowFormula, flowClock, userId, userRoleField } from '@napex/org/formulas';
import { countDml, countDmlRows, rowsNamed, runningLanguage, runningLocale, runningTimeZone, undoPoint } from '@napex/org/records';
import { formulaHostOf, orgRun, querierOf } from './apex-org-run.ts';
import { queryMany } from '@napex/org/querying';
import { logEmail, orgWideIdOf, save, type Verb } from '@napex/org/saving';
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
  checkStop: () => programOf(ctx).checkStop(),
  save: (verb: Verb, rows: ApexObject[]) =>
    save(saveHost(ctx), { verb, rows, allOrNone: false, ofFlow: true, asSObjects: true }).flatMap(({ errors, success }, index) =>
      errors.length && !success ? [{ index, code: errors[0]!.code, message: errors[0]!.message }] : []),
  queryMany: (queries: readonly Query[]) => queryMany(orgRun(ctx), querierOf(ctx), queries),
  hasOrgWideAddress: (address: string) => orgWideIdOf(saveHost(ctx), address) !== null,
  idsOf: (object: string) => rowsNamed(orgRun(ctx), object).flatMap((row) => (row.deleted ? [] : [row.id])),
  evaluateFormula: (formula: FlowFormula) => evaluateFlowFormula(formulaHostOf(ctx), formula),
  clock: () => {
    passTime(1);
    return flowClock({ timeZone: runningTimeZone(orgRun(ctx), ctx.loc) });
  },
  timeZone: () => runningTimeZone(orgRun(ctx), ctx.loc),
  userLocale: () => ({ locale: runningLocale(orgRun(ctx), ctx.loc), language: runningLanguage(orgRun(ctx), ctx.loc) }),
  companyCurrency: () => {
    if (ctx.orgSettings().multiCurrency) throw new NotImplementedError('the text of a currency in a flow of a multi-currency org', ctx.loc);
    return ctx.user().currency ?? 'USD';
  },
  userId: () => string(userId(formulaHostOf(ctx))),
  userRoleField: (field: string) => userRoleField(formulaHostOf(ctx), field),
  sobject: (name: string) => ctx.sobject(name),
  sobjectByKeyPrefix: (prefix: string) => ctx.sobjectByKeyPrefix(prefix),
  customLabel: (name: string) => programOf(ctx).customLabel(name),
  invocable: (className: string) => programOf(ctx).invocable(className),
  renderEmailTemplate: (templateId: string, whoId: string | null, whatId: string | null) => programOf(ctx).renderEmailTemplate(templateId, whoId, whatId),
  logEmail: (mail: LoggedEmail) => logEmail(saveHost(ctx), mail),
  listOf: (object: string, rows: ApexObject[]) => orgRun(ctx).host.listOf(object, rows),
  typedList: (type: string, items: Value[]) => ctx.listOf(type, items),
  entriesOf: (map: Value) => entriesOf(ctx, map),
  textOf: (value: Value) => ctx.toString(value),
  equals: (a: Value, b: Value) => ctx.equals(a, b),
  undoneIfItFails: <T>(work: () => T): T => {
    const before = undoPoint(orgRun(ctx));
    try {
      return work();
    } catch (err) {
      if (err instanceof ApexException) before.refuse();
      throw err;
    }
  },
  leavesOut: (...asked: Parameters<LeavesOut>) => programOf(ctx).leavesOut(...asked),
  warn: (message: string) => ctx.warn(message),
  runningTest: () => ctx.runningTest(),
  countDml: (rows: number) => countDml(orgRun(ctx), rows, ctx.loc),
  countDmlRows: (rows: number) => countDmlRows(orgRun(ctx), rows, ctx.loc),
});
