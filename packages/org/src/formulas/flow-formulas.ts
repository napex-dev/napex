// Flow formulas: a flow's formula or entry condition written with merge fields (`{!$Record.Amount__c}`), evaluated by the formula engine over a record (docs/explanation/design/data.md). A merge field may also name another formula of the flow (inlined), a variable or loop item the flow holds, or read `$Flow.CurrentDate` / `CurrentDateTime`.

import { findField, FLOW_FORMULA_GLOBALS, MS_PER_DAY, NotImplementedError, sobjectOf, string, type FieldDescribe, type FlowFormula, type FlowFormulaType, type SObjectDescribe } from '@napex/apex-model';
import { ORGANIZATION_ID, runningTimeZone, type StoredFields } from '../records/index.ts';
import { profileName, userId } from './flow-user.ts';
import { flowClock } from './flow-clock.ts';
import { evaluate, fieldsSource, type FormulaSource } from './formula-eval.ts';
import type { FormulaHost } from './formula-host.ts';

const FIELD_TYPE: Record<FlowFormulaType, string> = { boolean: 'boolean', string: 'string', number: 'double', date: 'date', datetime: 'datetime' };

interface Typed {
  fields: Map<string, FieldDescribe>;
  by: WeakMap<SObjectDescribe, Typed>;
}

const typed = (): Typed => ({ fields: new Map(), by: new WeakMap() });

const CACHED = typed();

function fieldOf(expression: string, type: FlowFormulaType, formula: string, objects: readonly (readonly [string, SObjectDescribe])[]): FieldDescribe {
  let held = CACHED;
  for (const [, d] of objects) held = held.by.get(d) ?? (held.by.set(d, typed()), held.by.get(d)!);
  const key = `${type}|${objects.map(([name]) => name).join(',')}|${expression}`;
  let f = held.fields.get(key);
  if (!f) held.fields.set(key, (f = { name: 'FlowFormula', type: FIELD_TYPE[type], formula, formulaTreatBlanksAs: 'BlankAsBlank' } as FieldDescribe));
  return f;
}

const MERGE_FIELD = /\{!\s*([^}]*?)\s*\}/g;

const BARE_API = /\$Api\.((?:Enterprise|Partner)_Server_URL_\d+)/gi;

function apiUrl(host: FormulaHost, name: string): string | undefined {
  const m = /^(Enterprise|Partner)_Server_URL_(\d+)$/i.exec(name);
  const domain = host.program.orgDomain();
  if (!m || !domain) return undefined;
  const version = Number(m[2]) / 10;
  return JSON.stringify(`https://${domain}/services/Soap/${m[1]!.toLowerCase() === 'enterprise' ? 'c' : 'u'}/${Number.isInteger(version) ? `${version}.0` : version}/${ORGANIZATION_ID.slice(0, 15)}`);
}

function engineFormula(host: FormulaHost, f: FlowFormula, expression = f.expression, reading: readonly string[] = []): string {
  return expression.replace(MERGE_FIELD, (_all, ref: string) => {
    const [head, ...path] = ref.split('.');
    const lower = head!.toLowerCase();
    const global = ref.toLowerCase();
    if (lower.startsWith('$') && !FLOW_FORMULA_GLOBALS.has(lower) && (f.entry || !FLOW_FORMULA_GLOBALS.has(global))) throw new NotImplementedError(`${f.what}: ${ref}`, host.loc);
    if (lower === '$flow' && path.length === 1) {
      const field = path[0]!.toLowerCase();
      const { ms, days } = flowClock({ timeZone: runningTimeZone(host.run, host.loc) });
      const d = new Date(days * MS_PER_DAY);
      if (field === 'currentdate') return `DATE(${d.getUTCFullYear()},${d.getUTCMonth() + 1},${d.getUTCDate()})`;
      if (field === 'currentdatetime') return `DATETIMEVALUE("${new Date(ms).toISOString().slice(0, 19).replace('T', ' ')}")`;
    }
    const other = path.length === 0 ? f.formulas?.[lower] : undefined;
    if (other !== undefined) {
      if (reading.includes(lower)) throw new NotImplementedError(`${f.what}: formula ${head} reads itself`, host.loc);
      return `(${engineFormula(host, f, other, [...reading, lower])})`;
    }
    if (lower === '$label' && path.length === 1) {
      const text = host.program.customLabel(path[0]!);
      if (text !== undefined) return JSON.stringify(text);
    }
    if (global === '$user.id') return JSON.stringify(userId(host));
    if (global === '$profile.name') return JSON.stringify(profileName(host));
    if (lower === '$api' && path.length === 1) {
      const url = apiUrl(host, path[0]!);
      if (url) return url;
    }
    if (f.held?.[lower] && !path.length) return `$${lower}.${HELD_FIELD}`;
    if (f.elements?.[lower] && path.length) return `$${lower}.${path.join('.')}`;
    if (lower === '$record' && path.length) return path.join('.');
    if (lower === '$setup' && path.length === 2) return ref;
    if (lower === '$record__prior' && path.length === 1) return ref;
    throw new NotImplementedError(`${f.what}: ${ref}`, host.loc);
  })
    .replace(BARE_API, (all, name: string) => apiUrl(host, name) ?? all)
    .replace(BARE_RECORD, (_all, prior: string | undefined, path: string) => {
      if (!prior) return path;
      if (f.prior) return `PRIORVALUE(${path})`;
      if (!f.entry || !blankWhileNew(f.object, path)) throw new NotImplementedError(`${f.what}: $Record__Prior.${path}, as the record is new`, host.loc);
      return `${NEW_PRIOR}.${path}`;
    });
}

const NEW_PRIOR = '$record__prior';

const TEXT_LIKE = new Set(['id', 'reference', 'string', 'textarea', 'picklist', 'email', 'phone', 'url']);

const BLANK_WHILE_NEW = new Set([...TEXT_LIKE, 'multipicklist', 'double', 'currency', 'percent', 'boolean', 'date', 'datetime', 'time']);

function blankWhileNew(object: SObjectDescribe | undefined, path: string): boolean {
  const field = object && findField(object, path);
  return !!field && BLANK_WHILE_NEW.has(field.type) && !field.formula && !field.rollup && field.name !== 'IsDeleted';
}

const BARE_RECORD = /\$Record(__Prior)?\.(\w+(?:\.\w+)*)/gi;

const sourceOf = (host: FormulaHost, d: SObjectDescribe, r: FlowFormula['prior']) => fieldsSource(host, d, r ? (sobjectOf(r)!.fields as StoredFields) : new Map());

const emptyTextSource = (src: FormulaSource): FormulaSource => ({ ...src, stored: (field) => src.stored(field) ?? (TEXT_LIKE.has(field.type) ? string('') : null) });

const NO_OBJECT: SObjectDescribe = { name: '', fields: [] };

const HELD_FIELD = 'Value';

const heldObject = (type: FlowFormulaType): SObjectDescribe => ({ name: '', fields: [{ name: HELD_FIELD, type: FIELD_TYPE[type] } as FieldDescribe] });

const HELD: Record<FlowFormulaType, SObjectDescribe> = { boolean: heldObject('boolean'), string: heldObject('string'), number: heldObject('number'), date: heldObject('date'), datetime: heldObject('datetime') };

const heldSource = ({ type, value }: NonNullable<FlowFormula['held']>[string]): FormulaSource => ({ describe: HELD[type], stored: value, parent: () => undefined, readWhenReached: true });

export function evaluateFlowFormula(host: FormulaHost, f: FlowFormula) {
  const object = f.object ?? NO_OBJECT;
  const read = (r: FlowFormula['prior']) => (f.entry ? emptyTextSource(sourceOf(host, object, r)) : sourceOf(host, object, r));
  const record = read(f.record);
  const prior = f.prior ? read(f.prior) : record;
  const formula = engineFormula(host, f);
  const elements = Object.entries(f.elements ?? {});
  const held = Object.entries(f.held ?? {});
  const sources = Object.fromEntries([
    ...elements.map(([name, e]) => [`$${name}`, sourceOf(host, e.object, e.record)] as const),
    ...held.map(([name, h]) => [`$${name}`, heldSource(h)] as const),
  ]);
  if (!f.prior && f.entry) sources[NEW_PRIOR] = read(undefined);
  const objects = [['', object] as const, ...elements.map(([name, e]) => [name, e.object] as const), ...held.map(([name, h]) => [name, HELD[h.type]] as const)];
  return evaluate(host, record, fieldOf(formula, f.type, formula, objects), 0, { prior, isNew: !f.prior, what: f.what, sources, flow: true });
}
