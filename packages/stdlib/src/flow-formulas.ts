// Flow formulas: a flow's formula or entry condition written with merge fields (`{!$Record.Amount__c}`), evaluated by the formula engine over a record (docs/explanation/design/data.md). A merge field may also name another formula of the flow (inlined) or read `$Flow.CurrentDate` / `CurrentDateTime`.

import { MS_PER_DAY, NotImplementedError, sobjectOf, type FieldDescribe, type FlowFormula, type FlowFormulaType, type NativeContext, type SObjectDescribe } from '@napex/plugin-api';
import type { StoredFields } from './order-of-execution/stored-row.ts';
import { flowClock } from './flow-clock.ts';
import { ORGANIZATION_ID } from './userinfo.ts';
import { evaluate, fieldsSource } from './formula-eval.ts';

const FIELD_TYPE: Record<FlowFormulaType, string> = { boolean: 'boolean', string: 'string', number: 'double', date: 'date', datetime: 'datetime' };

/**
 * A flow formula as the formula field it is: built once per expression and type, so the parsed formula and its field types are kept.
 * A flow formula treats a blank number as blank, not as zero (case triggers/046).
 */
const fields = new Map<string, FieldDescribe>();

function fieldOf(expression: string, type: FlowFormulaType, formula: string, objects: string): FieldDescribe {
  const key = `${type}|${objects}|${expression}`;
  let f = fields.get(key);
  if (!f) fields.set(key, (f = { name: 'FlowFormula', type: FIELD_TYPE[type], formula, formulaTreatBlanksAs: 'BlankAsBlank' } as FieldDescribe));
  return f;
}

const MERGE_FIELD = /\{!\s*([^}]*?)\s*\}/g;

/** `$Api.Enterprise_Server_URL_600` written without merge braces, as a formula's own text has it. */
const BARE_API = /\$Api\.((?:Enterprise|Partner)_Server_URL_\d+)/gi;

/** `$Api.Enterprise_Server_URL_<n>` / `Partner_Server_URL_<n>` as a string literal: the org's SOAP endpoint for API version n/10, `<domain>/services/Soap/c/60.0/<15-character org Id>` (case core/046). */
function apiUrl(ctx: NativeContext, name: string): string | undefined {
  const m = /^(Enterprise|Partner)_Server_URL_(\d+)$/i.exec(name);
  const host = ctx.orgDomain();
  if (!m || !host) return undefined;
  const version = Number(m[2]) / 10;
  return JSON.stringify(`https://${host}/services/Soap/${m[1]!.toLowerCase() === 'enterprise' ? 'c' : 'u'}/${Number.isInteger(version) ? `${version}.0` : version}/${ORGANIZATION_ID.slice(0, 15)}`);
}

/**
 * The engine's formula for a flow's: `{!$Record.X}` is the field `X`, `{!$Record__Prior.X}` is `PRIORVALUE(X)`, `{!$Setup.Setting__c.X}` stays as it is (the engine reads the hierarchy setting, case triggers/050). `{!Other}` naming another formula
 * of the flow is that formula, inlined in parentheses (a cycle is a gap); `$Flow.CurrentDate` and `CurrentDateTime` are literals of the flow clock. `{!Get_X.Field}` of a Get Records element (`f.elements`) is the global `$get_x.Field`, read from the record that element found, blank when it found none. A merge field of
 * anything else (a flow variable, another `$Flow` field, a relationship of `$Record__Prior`) is a gap, and so is `$Record__Prior` on a created record.
 */
function engineFormula(ctx: NativeContext, f: FlowFormula, clock: ReturnType<typeof flowClock>, expression = f.expression, reading: readonly string[] = []): string {
  return expression.replace(MERGE_FIELD, (_all, ref: string) => {
    const [head, ...path] = ref.split('.');
    const lower = head!.toLowerCase();
    if (lower === '$flow' && path.length === 1) {
      const field = path[0]!.toLowerCase();
      const { ms, days } = clock;
      const d = new Date(days * MS_PER_DAY);
      if (field === 'currentdate') return `DATE(${d.getUTCFullYear()},${d.getUTCMonth() + 1},${d.getUTCDate()})`;
      if (field === 'currentdatetime') return `DATETIMEVALUE("${new Date(ms).toISOString().slice(0, 19).replace('T', ' ')}")`;
    }
    const other = path.length === 0 ? f.formulas?.[lower] : undefined;
    if (other !== undefined) {
      if (reading.includes(lower)) throw new NotImplementedError(`${f.what}: formula ${head} reads itself`, ctx.loc);
      return `(${engineFormula(ctx, f, clock, other, [...reading, lower])})`;
    }
    if (lower === '$label' && path.length === 1) {
      const text = ctx.customLabel(path[0]!);
      if (text !== undefined) return JSON.stringify(text);
    }
    if (lower === '$api' && path.length === 1) {
      const url = apiUrl(ctx, path[0]!);
      if (url) return url;
    }
    if (f.elements?.[lower] && path.length) return `$${lower}.${path.join('.')}`;
    if (lower === '$record' && path.length) return path.join('.');
    if (lower === '$setup' && path.length === 2) return ref;
    if (lower === '$record__prior' && path.length === 1) {
      if (!f.prior) throw new NotImplementedError(`${f.what}: ${ref}, as the record is new`, ctx.loc);
      return `PRIORVALUE(${path[0]})`;
    }
    throw new NotImplementedError(`${f.what}: ${ref}`, ctx.loc);
  })
    .replace(BARE_API, (all, name: string) => apiUrl(ctx, name) ?? all)
    .replace(BARE_RECORD, (_all, prior: string | undefined, path: string) => {
      if (!prior) return path;
      if (!f.prior) throw new NotImplementedError(`${f.what}: $Record__Prior.${path}, as the record is new`, ctx.loc);
      return `PRIORVALUE(${path})`;
    });
}

/** `$Record.X` and `$Record__Prior.X` written without merge braces, as a flow built from a workflow rule has them. */
const BARE_RECORD = /\$Record(__Prior)?\.(\w+(?:\.\w+)*)/gi;

/** A record as a formula source; none (a Get Records that found nothing) is a record with every field blank. */
const sourceOf = (ctx: NativeContext, d: SObjectDescribe, r: FlowFormula['prior']) => fieldsSource(ctx, d, r ? (sobjectOf(r)!.fields as StoredFields) : new Map());

/** The value of a flow formula over `$Record`, with `$Record__Prior` as what PRIORVALUE and ISCHANGED read. */
export function evaluateFlowFormula(ctx: NativeContext, f: FlowFormula) {
  const record = sourceOf(ctx, f.object, f.record);
  const prior = f.prior ? sourceOf(ctx, f.object, f.prior) : record;
  const formula = engineFormula(ctx, f, flowClock(ctx));
  const elements = Object.entries(f.elements ?? {});
  const sources = Object.fromEntries(elements.map(([name, e]) => [`$${name}`, sourceOf(ctx, e.object, e.record)]));
  const objects = elements.map(([name, e]) => `${name}:${e.object.name}`).join(',');
  return evaluate(ctx, record, fieldOf(formula, f.type, formula, objects), 0, { prior, isNew: !f.prior, what: f.what, sources });
}
