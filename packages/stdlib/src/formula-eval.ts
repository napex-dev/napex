// Evaluating a formula over a record (docs/explanation/design/data.md, docs/explanation/design/saves.md): a formula field's or a validation rule's, by @napex/formula, with the field values, parents, `$User` and `$Setup` it reads put in place.

import {
  Evaluator,
  FormulaError,
  SchemaMap,
  createDefaultRegistry,
  extractFieldsByCategory,
  isDate,
  isSfTime,
  markDateTime,
  parseFormula,
  toText,
  type ASTNode,
  type ExtractedFields,
  type FormulaRecord,
  type FormulaValue,
  type SalesforceFieldType,
} from '@napex/formula';
import {
  Decimal,
  MS_PER_DAY,
  NotImplementedError,
  boolean,
  dateValue,
  datetimeValue,
  decimal,
  findField,
  findRelationship,
  integer,
  nowMs,
  string,
  temporalOf,
  timeValue,
  type FieldDescribe,
  type NativeContext,
  type SObjectDescribe,
  type Value,
} from '@napex/plugin-api';
import { orgStore, rowsNamed, type StoredRecord } from './org-store.ts';
import { unmadeFields } from './auto-number.ts';
import { offsetAt } from './dates.ts';
import { setScale } from './decimal-rounding.ts';
import { emptyRollupValue, rollupValue } from './rollup.ts';
import { hierarchySettingValue } from './settings.ts';
import { runningUserId } from './userinfo.ts';

/** A record a formula reads: its fields' values and its parents. */
export interface FormulaSource {
  describe: SObjectDescribe;
  /** The value a field holds, formula fields aside. */
  stored(f: FieldDescribe): Value;
  /** The parent record through a lookup, if there is one. */
  parent(lookup: FieldDescribe): FormulaSource | undefined;
  /** A roll-up's value, for a source that computes it (a stored record); the others read what they hold. */
  rollup?(f: FieldDescribe): Value;
}

/** How one evaluation differs from a formula field's on a saved record. */
export interface EvalOptions {
  /** Drop the trailing zeros of a number result, down to the scale of the numbers read (recalculateFormulas). */
  trim?: boolean;
  /** The record as it was saved before: what PRIORVALUE and ISCHANGED read. On an insert, the record itself. */
  prior?: FormulaSource;
  /** What ISNEW() answers. */
  isNew?: boolean;
  /** Records a formula reads as a global of its own (`$Get_X.Field`), by lower-cased name with the `$`: a flow's Get Records results. */
  sources?: Readonly<Record<string, FormulaSource>>;
  /** What the formula is, for a gap's message: `validation rule Obj.Rule`. A formula field's by default. */
  what?: string;
}

/** A set of field values as a source: a stored record's, or a record about to be saved. Parents are read from the org store. */
export function fieldsSource(ctx: NativeContext, describe: SObjectDescribe, fields: StoredRecord['fields']): FormulaSource {
  return {
    describe,
    stored: (f) => {
      const held = fields.get(f.name.toLowerCase())?.value;
      const id = fields.get('id')?.value;
      if (held === undefined && f.autoNumber && id?.t === 'String') {
        const gap = unmadeFields(describe, id.v, fields)?.get(f.name.toLowerCase());
        if (gap) throw new NotImplementedError(gap, ctx.loc);
      }
      return held ?? null;
    },
    parent: (lookup) => byId(ctx, fields.get(lookup.name.toLowerCase())?.value ?? null),
    // A record not saved yet has no child rows.
    rollup: (f) => {
      const id = fields.get('id')?.value;
      return id?.t === 'String' ? rollupValue(ctx, id.v, f, (c, cf) => fieldValue(ctx, storedSource(ctx, c), cf, 0)) : emptyRollupValue(f);
    },
  };
}

export const storedSource = (ctx: NativeContext, r: StoredRecord): FormulaSource => fieldsSource(ctx, r.describe, r.fields);

export function byId(ctx: NativeContext, id: Value): FormulaSource | undefined {
  if (id?.t !== 'String') return undefined;
  const r = orgStore(ctx).records.get(id.v);
  return r && !r.deleted ? storedSource(ctx, r) : undefined;
}

const ORG_TIME_ZONE = { name: 'FormulaOrgTimeZone' };

/** The time zone of the org's Organization row, if the run has one: formulas read dates in it. Read once per run. */
function orgTimeZone(ctx: NativeContext): string | undefined {
  return ctx.runState(ORG_TIME_ZONE, () => {
    for (const r of rowsNamed(ctx, 'Organization')) {
      const zone = r.fields.get('timezonesidkey')?.value;
      if (zone?.t === 'String') return { zone: zone.v };
    }
    return {};
  }).zone;
}

/** Formulas of formula fields may refer to other formula fields; the org allows 10 levels. */
const MAX_NESTING = 10;

/** A field's value for a source: computed if it is a roll-up or a formula field. */
export function fieldValue(ctx: NativeContext, src: FormulaSource, f: FieldDescribe, depth: number): Value {
  if (f.rollup && src.rollup) return src.rollup(f);
  return f.formula ? evaluate(ctx, src, f, depth) : src.stored(f);
}

const parsed = new Map<string, { ast: ASTNode; refs: ExtractedFields }>();

function parsedFormula(ctx: NativeContext, what: string, formula: string): { ast: ASTNode; refs: ExtractedFields } {
  let p = parsed.get(formula);
  if (!p) {
    try {
      p = { ast: parseFormula(formula), refs: extractFieldsByCategory(formula) };
    } catch (err) {
      throw new NotImplementedError(`${what}: ${(err as Error).message}`, ctx.loc);
    }
    parsed.set(formula, p);
  }
  return p;
}

/** Errors the org shows as #Error! on the record: the field reads as null. Any other is a gap in the engine. */
const RUNTIME_ERROR = /division by zero|invalid date|invalid day|invalid month|cannot convert|out of range|overflow/i;

/** One registry for every evaluation: building one is costly, and nothing in it depends on the run. */
export const registry = createDefaultRegistry();

type Schema = Record<string, { name: string; type: SalesforceFieldType }[]>;

/**
 * The field types a formula sees, built on its first evaluation and kept: the same for every row,
 * unless a path goes through a lookup to several types, where it depends on the parent's type.
 */
const schemaMaps = new WeakMap<FieldDescribe, SchemaMap>();

/** What one evaluation collects while it puts field values in place. */
interface Build {
  /** Field types by path; undefined when the formula's SchemaMap is already built. */
  schema?: Schema;
  /** A path went through a lookup to several types, so the schema may differ by row. */
  varies: boolean;
  /** The largest scale among the Decimals the formula read: recalculateFormulas keeps at least that many decimals (case soql/128). */
  scale: number;
}

/** The value of `f.formula` over a source, as a field of `f`'s type holds it. */
export function evaluate(ctx: NativeContext, src: FormulaSource, f: FieldDescribe, depth: number, options: EvalOptions = {}): Value {
  const what = options.what ?? `the formula of ${src.describe.name}.${f.name}`;
  const raw = evaluateRaw(ctx, src, f, depth, options);
  return raw.failed ? null : fromFormula(ctx, what, f, raw.result, options.trim ? raw.scale : undefined);
}

/** What the engine gave for a formula, before it is made a field's value. `failed`: the org shows #Error! on the record. */
export interface RawResult {
  result: FormulaValue;
  failed: boolean;
  /** The largest scale among the Decimals the formula read. */
  scale: number;
}

/** The engine's result for `f.formula` over a source, as it gave it. */
export function evaluateRaw(ctx: NativeContext, src: FormulaSource, f: FieldDescribe, depth: number, options: EvalOptions = {}): RawResult {
  const d = src.describe;
  const what = options.what ?? `the formula of ${d.name}.${f.name}`;
  if (depth > MAX_NESTING) throw new NotImplementedError(`${what}: formula fields nested more than ${MAX_NESTING} deep`, ctx.loc);
  const { ast, refs } = parsedFormula(ctx, what, f.formula!);
  const other = [...refs.customMetadata, ...refs.customPermissions];
  if (other.length) throw new NotImplementedError(`${what}: ${other[0]}`, ctx.loc);

  const cached = schemaMaps.get(f);
  const build: Build = { schema: cached ? undefined : { $record: schemaOf(d) }, varies: false, scale: 0 };
  const record: FormulaRecord = {};
  for (const path of refs.objectFields) place(ctx, src, what, path.split('.'), record, build, undefined, depth);
  // The saved values PRIORVALUE and ISCHANGED read are the record's own fields; a path through a parent has no prior value.
  let priorRecord: FormulaRecord | undefined;
  if (options.prior) {
    priorRecord = {};
    const scratch: Build = { varies: false, scale: 0 };
    for (const path of refs.objectFields) if (!path.includes('.')) place(ctx, options.prior, what, [path], priorRecord, scratch, undefined, depth);
  }
  const globals: Record<string, FormulaRecord> = {};
  for (const [name, fields] of Object.entries(refs.globals)) globals[name] = options.sources?.[name.toLowerCase()] ? sourceRecord(ctx, what, name, options.sources[name.toLowerCase()]!, fields, build, depth) : globalRecord(ctx, what, name, fields, build, depth);
  if (refs.customSettings.length) globals.$Setup = setupRecord(ctx, what, refs.customSettings, build);
  // `$Label.Name`: the custom label's value (case soql/164).
  if (refs.customLabels.length) globals.$Label = labelsRecord(ctx, what, refs.customLabels, /^([A-Za-z0-9]+)__.+__[a-z]+$/.exec(f.name)?.[1]);
  let schema = cached;
  if (!schema) {
    schema = new SchemaMap(build.schema!);
    if (!build.varies) schemaMaps.set(f, schema);
  }

  const timeZone = orgTimeZone(ctx) ?? ctx.user().timeZone;
  // TODAY() and DATEVALUE(datetime) are dates in the org's time zone (its Organization row), not the running user's as Date.today() is (case soql/072).
  const localDate = (instant: Date) => new Date(Math.floor((instant.getTime() + offsetAt(timeZone, instant.getTime())) / MS_PER_DAY) * MS_PER_DAY);
  const evaluator = new Evaluator(registry, { record, globals, priorRecord, isNew: options.isNew }, { schema, localDate, now: new Date(nowMs()), treatBlanksAsZeroes: f.formulaTreatBlanksAs === 'BlankAsZero' });
  let result: FormulaValue;
  try {
    result = evaluator.evaluate(ast);
  } catch (err) {
    if (err instanceof FormulaError && RUNTIME_ERROR.test(err.message)) return { result: null, failed: true, scale: build.scale };
    throw new NotImplementedError(`${what}: ${(err as Error).message}`, ctx.loc);
  }
  return { result, failed: false, scale: build.scale };
}

/**
 * Puts the value at a field path (`Parent__r.Owner.Name`) into the formula's record, and the
 * field types of each object on it into the schema, under the path (after `prefix`, for `$User`).
 */
function place(ctx: NativeContext, src: FormulaSource, what: string, parts: string[], record: FormulaRecord, build: Build, prefix: string | undefined, depth: number): void {
  let at: FormulaSource | undefined = src;
  let describe = src.describe;
  let target = record;
  for (const [i, part] of parts.slice(0, -1).entries()) {
    // A polymorphic lookup names the parent's type: `Owner:User`.
    const lookup = findRelationship(describe, part.split(':')[0]!);
    if (!lookup) throw new NotImplementedError(`${what}: ${parts.join('.')}, as the schema has no relationship ${describe.name}.${part}`, ctx.loc);
    at = at?.parent(lookup);
    const single = part.includes(':') ? part.split(':')[1]! : lookup.referenceTo?.length === 1 ? lookup.referenceTo[0]! : undefined;
    if (!single) build.varies = true;
    const parentDescribe = (single ? ctx.sobject(single) : undefined) ?? at?.describe;
    if (!parentDescribe) throw new NotImplementedError(`${what}: ${parts.join('.')}, through a lookup to several types`, ctx.loc);
    describe = parentDescribe;
    if (build.schema) build.schema[[...(prefix ? [prefix] : []), ...parts.slice(0, i + 1)].join('.')] ??= schemaOf(describe);
    // Without a parent the path still leads to a blank field of its type: `Parent__r.Score__c + 1` is 1 when blanks are zeroes (case soql/067).
    const next = target[part];
    target = next !== undefined && next !== null && typeof next === 'object' && !(next instanceof Date) ? (next as FormulaRecord) : (target[part] = {});
  }
  const name = parts[parts.length - 1]!;
  const field = findField(describe, name);
  if (!field) throw new NotImplementedError(`${what}: ${parts.join('.')}, which the schema does not list`, ctx.loc);
  const value = at ? fieldValue(ctx, at, field, depth + 1) : null;
  if (value?.t === 'Decimal') build.scale = Math.max(build.scale, value.v.scale);
  target[name] = at ? toFormula(ctx, value) : null;
}

/** A global that is a record the run holds (`$Get_X`, a flow's Get Records result): the fields the formula reads from it, typed by its object. */
function sourceRecord(ctx: NativeContext, what: string, name: string, src: FormulaSource, fields: string[], build: Build, depth: number): FormulaRecord {
  if (build.schema) build.schema[name] ??= schemaOf(src.describe);
  const out: FormulaRecord = {};
  for (const path of fields) place(ctx, src, what, path.split('.').slice(1), out, build, name, depth);
  return out;
}

/** `$Label.<Name>`: each custom label a formula reads, with its value. A package's formula reads its own label of the name first. */
function labelsRecord(ctx: NativeContext, what: string, paths: string[], namespace?: string): FormulaRecord {
  const out: FormulaRecord = {};
  for (const path of paths) {
    const name = path.split('.')[1]!;
    const value = (namespace ? ctx.customLabel(`${namespace}.${name}`) : undefined) ?? ctx.customLabel(name);
    if (value === undefined) throw new NotImplementedError(`${what}: ${path}, which the project's source lacks`, ctx.loc);
    out[name] = value;
  }
  return out;
}

/** `$User`: its Id and locale settings as the run's user settings give them; other fields from its record, if the run has one. */
function globalRecord(ctx: NativeContext, what: string, name: string, fields: string[], build: Build, depth: number): FormulaRecord {
  if (name.toLowerCase() !== '$user') throw new NotImplementedError(`${what}: ${name}`, ctx.loc);
  const settings = ctx.user();
  const known: Record<string, string> = { id: runningUserId(ctx), timezonesidkey: settings.timeZone, localesidkey: settings.locale, languagelocalekey: settings.language ?? 'en_US' };
  // The User object's field types, so a blank number field of the user reads as 0 when blanks are zeroes.
  const userDescribe = ctx.sobject('User');
  if (build.schema && userDescribe) build.schema[name] ??= schemaOf(userDescribe);
  const out: FormulaRecord = {};
  const user = byId(ctx, { t: 'String', v: runningUserId(ctx) });
  for (const path of fields) {
    const parts = path.split('.').slice(1);
    const setting = parts.length === 1 ? known[parts[0]!.toLowerCase()] : undefined;
    if (setting !== undefined) {
      out[parts[0]!] = setting;
      continue;
    }
    if (!user) throw new NotImplementedError(`${what}: ${path}, as the run has no record of the running user. Name it with --user-name`, ctx.loc);
    place(ctx, user, what, parts, out, build, name, depth);
  }
  return out;
}

/** `$Setup.<Setting>__c.<Field>__c`: a hierarchy custom setting's value for the running user, as `getInstance()` gives it (case dml/142). */
function setupRecord(ctx: NativeContext, what: string, paths: string[], build: Build): FormulaRecord {
  const out: FormulaRecord = {};
  for (const path of paths) {
    const [, type, name, ...rest] = path.split('.');
    const describe = type ? ctx.sobject(type) : undefined;
    const field = describe && name ? findField(describe, name) : undefined;
    if (!describe || !field || rest.length) throw new NotImplementedError(`${what}: ${path}, which the schema does not list as a field of a custom setting`, ctx.loc);
    if (!describe.customSetting || !findField(describe, 'SetupOwnerId')) throw new NotImplementedError(`${what}: ${path}, as ${describe.name} is no hierarchy custom setting`, ctx.loc);
    if (build.schema) build.schema[`$Setup.${type}`] ??= schemaOf(describe);
    const setting = (out[type!] ??= {}) as FormulaRecord;
    setting[name!] = toFormula(ctx, hierarchySettingValue(ctx, describe, field, runningUserId(ctx)));
  }
  return out;
}

const schemas = new WeakMap<SObjectDescribe, { name: string; type: SalesforceFieldType }[]>();

function schemaOf(d: SObjectDescribe): { name: string; type: SalesforceFieldType }[] {
  let s = schemas.get(d);
  if (!s) {
    s = d.fields.map((f) => ({ name: f.name, type: (f.type === 'long' ? 'double' : f.type) as SalesforceFieldType }));
    schemas.set(d, s);
  }
  return s;
}

/** An Apex value as the formula engine reads it. */
function toFormula(ctx: NativeContext, v: Value): FormulaValue {
  if (v === null) return null;
  switch (v.t) {
    case 'String':
    case 'Boolean':
    case 'Integer':
    case 'Double':
      return v.v;
    case 'Long':
      return Number(v.v);
    case 'Decimal':
      return v.v.toNumber();
    case 'Ref': {
      const t = temporalOf(v);
      if (t?.kind === 'Date') return new Date(t.key * MS_PER_DAY);
      if (t?.kind === 'Datetime') return markDateTime(new Date(t.key));
      if (t?.kind === 'Time') return { timeInMillis: t.key };
      throw new NotImplementedError(`a formula reading a ${v.v.type.name}`, ctx.loc);
    }
  }
}

const TEXT = new Set(['string', 'textarea', 'picklist', 'multipicklist', 'combobox', 'phone', 'email', 'url', 'encryptedstring', 'id', 'reference']);

/**
 * The engine's result as the field holds it: numbers rounded to the field's scale, empty text as null.
 * A query keeps the scale's zeros (31.50); recalculateFormulas drops them (10, 0.4), down to the scale of the numbers it read (8.00) (cases soql/067, 070).
 */
function fromFormula(ctx: NativeContext, what: string, f: FieldDescribe, r: FormulaValue, keepScale: number | undefined): Value {
  if (f.type === 'boolean') return boolean(r === true);
  if (r === null || r === undefined) return null;
  if (TEXT.has(f.type)) {
    const text = toText(r);
    return text ? string(text) : null;
  }
  if (typeof r === 'number' && Number.isFinite(r)) {
    if (f.type === 'int') return integer(Math.round(r));
    if (f.type === 'double' || f.type === 'currency' || f.type === 'percent') {
      const exact = Decimal.fromDouble(r);
      const rounded = f.scale === undefined ? exact : setScale(exact, f.scale, 'HALF_UP');
      return decimal(keepScale === undefined ? rounded : withoutTrailingZeros(rounded, keepScale));
    }
  }
  if (isDate(r)) {
    if (f.type === 'date') return dateValue(Math.floor(r.getTime() / MS_PER_DAY));
    if (f.type === 'datetime') return datetimeValue(r.getTime());
  }
  if (isSfTime(r) && f.type === 'time') return timeValue(r.timeInMillis);
  throw new NotImplementedError(`${what}: a ${typeof r} result for a ${f.type} field`, ctx.loc);
}

function withoutTrailingZeros(d: Decimal, keep: number): Decimal {
  let { unscaled, scale } = d;
  while (scale > keep && unscaled % 10n === 0n) {
    unscaled /= 10n;
    scale--;
  }
  return new Decimal(unscaled, scale);
}
