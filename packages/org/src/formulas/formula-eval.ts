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
  ApexException,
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
  type SObjectDescribe,
  type Value,
} from '@napex/apex-model';
import { type StoredRecord, unmadeFields, hierarchySettingValue, runningUserId, gapOfHeld, runningLanguage, runningLocale, runningTimeZone, orgZone } from '../records/index.ts';
import { addressMembers, isAddress, offsetAt, setScale } from '@napex/apex-values';
import { childRows, countRollup, emptyRollupValue, foldRollup, passes, rollupPlan } from './rollup.ts';
import { compoundAddress, hiddenName, unrecordedInFormulas } from './composed-fields.ts';
import type { FormulaHost } from './formula-host.ts';

export interface FormulaSource {
  describe: SObjectDescribe;
  stored(f: FieldDescribe): Value;
  parent(lookup: FieldDescribe): FormulaSource | undefined;
  rollup?(f: FieldDescribe): Value;
  readWhenReached?: true;
}

export interface EvalOptions {
  trim?: boolean;
  prior?: FormulaSource;
  isNew?: boolean;
  sources?: Readonly<Record<string, FormulaSource>>;
  what?: string;
  flow?: boolean;
}

export function slotValue(host: FormulaHost, describe: SObjectDescribe, fields: StoredRecord['fields'], deleted: boolean, f: FieldDescribe): Value {
  if (f.name === 'IsDeleted' && f.type === 'boolean') return boolean(deleted);
  const held = fields.get(f.name.toLowerCase())?.value;
  const gap = gapOfHeld(describe.name, f.name, held);
  if (gap) throw new NotImplementedError(gap, host.loc);
  const id = fields.get('id')?.value;
  if (held === undefined && f.autoNumber && id?.t === 'String') {
    const unmade = unmadeFields(describe, id.v, fields)?.get(f.name.toLowerCase());
    if (unmade) throw new NotImplementedError(unmade, host.loc);
  }
  return held ?? null;
}

export function fieldsSource(host: FormulaHost, describe: SObjectDescribe, fields: StoredRecord['fields'], deleted = false): FormulaSource {
  return {
    describe,
    stored: (f) => {
      if (unrecordedInFormulas(describe, fields, f)) throw new NotImplementedError(`a formula that reads ${describe.name}.${f.name}`, host.loc);
      return f.type === 'address' ? compoundAddress(host, describe, fields, f) : slotValue(host, describe, fields, deleted, f);
    },
    parent: (lookup) => byId(host, fields.get(lookup.name.toLowerCase())?.value ?? null),
    rollup: (f) => {
      const id = fields.get('id')?.value;
      return id?.t === 'String' ? rollupValue(host, id.v, f) : emptyRollupValue(f);
    },
  };
}

export const storedSource = (host: FormulaHost, r: StoredRecord): FormulaSource => fieldsSource(host, r.describe, r.fields, r.deleted);

export function byId(host: FormulaHost, id: Value): FormulaSource | undefined {
  if (id?.t !== 'String') return undefined;
  const r = host.run.store.records.get(id.v);
  if (!r || r.deleted) return undefined;
  const source = storedSource(host, r);
  return { ...source, stored: (f) => (hiddenName(r.describe, f) ? null : source.stored(f)) };
}

export function rollupValue(host: FormulaHost, parentId: string, f: FieldDescribe): Value {
  const plan = rollupPlan(host, f);
  const read = (child: StoredRecord, field: FieldDescribe) => fieldValue(host, storedSource(host, child), field, 0);
  const rows = childRows(host, parentId, plan).filter((c) => plan.filters.every((t) => passes(host, f, read(c, t.field), t.field, t.operation, t.value)));
  return f.rollup!.op === 'count' ? countRollup(f, rows.length) : foldRollup(host, f, rows.map((c) => read(c, plan.summarized!)));
}

const MAX_NESTING = 10;

export function fieldValue(host: FormulaHost, src: FormulaSource, f: FieldDescribe, depth: number): Value {
  if (f.rollup && src.rollup) return src.rollup(f);
  return f.formula ? evaluate(host, src, f, depth) : src.stored(f);
}

const parsed = new Map<string, { ast: ASTNode; refs: ExtractedFields }>();

function parsedFormula(host: FormulaHost, what: string, formula: string): { ast: ASTNode; refs: ExtractedFields } {
  let p = parsed.get(formula);
  if (!p) {
    try {
      p = { ast: parseFormula(formula), refs: extractFieldsByCategory(formula) };
    } catch (err) {
      throw new NotImplementedError(`${what}: ${(err as Error).message}`, host.loc);
    }
    parsed.set(formula, p);
  }
  return p;
}

const RUNTIME_ERROR = /division by zero|invalid date|invalid day|invalid month|cannot convert|out of range|overflow/i;

export const registry = createDefaultRegistry();

type Schema = Record<string, { name: string; type: SalesforceFieldType }[]>;

const schemaMaps = new WeakMap<FieldDescribe, SchemaMap>();

interface Build {
  schema?: Schema;
  varies: boolean;
  scale: number;
  flow?: boolean;
}

export function evaluate(host: FormulaHost, src: FormulaSource, f: FieldDescribe, depth: number, options: EvalOptions = {}): Value {
  const what = options.what ?? `the formula of ${src.describe.name}.${f.name}`;
  const raw = evaluateRaw(host, src, f, depth, options);
  return raw.failed ? null : fromFormula(host, what, f, raw.result, options.trim ? raw.scale : undefined);
}

export interface RawResult {
  result: FormulaValue;
  failed: boolean;
  scale: number;
  wholeAfterQuotient?: boolean;
}

export function evaluateRaw(host: FormulaHost, src: FormulaSource, f: FieldDescribe, depth: number, options: EvalOptions = {}): RawResult {
  const d = src.describe;
  const what = options.what ?? `the formula of ${d.name}.${f.name}`;
  if (depth > MAX_NESTING) throw new NotImplementedError(`${what}: formula fields nested more than ${MAX_NESTING} deep`, host.loc);
  const { ast, refs } = parsedFormula(host, what, f.formula!);
  const other = [...refs.customMetadata, ...refs.customPermissions];
  if (other.length) throw new NotImplementedError(`${what}: ${other[0]}`, host.loc);

  const cached = schemaMaps.get(f);
  const build: Build = { schema: cached ? undefined : { $record: schemaOf(d) }, varies: false, scale: 0, flow: options.flow };
  const record: FormulaRecord = {};
  for (const path of refs.objectFields) place(host, src, what, path.split('.'), record, build, undefined, depth);
  let priorRecord: FormulaRecord | undefined;
  if (options.prior) {
    priorRecord = {};
    const scratch: Build = { varies: false, scale: 0, flow: options.flow };
    for (const path of refs.objectFields) if (!path.includes('.')) place(host, options.prior, what, [path], priorRecord, scratch, undefined, depth);
  }
  const globals: Record<string, FormulaRecord> = {};
  for (const [name, fields] of Object.entries(refs.globals)) globals[name] = options.sources?.[name.toLowerCase()] ? sourceRecord(host, what, name, options.sources[name.toLowerCase()]!, fields, build, depth) : globalRecord(host, what, name, fields, build, depth);
  if (refs.customSettings.length) globals.$Setup = setupRecord(host, what, refs.customSettings, build);
  if (refs.customLabels.length) globals.$Label = labelsRecord(host, what, refs.customLabels, /^([A-Za-z0-9]+)__.+__[a-z]+$/.exec(f.name)?.[1]);
  let schema = cached;
  if (!schema) {
    schema = new SchemaMap(build.schema!);
    if (!build.varies) schemaMaps.set(f, schema);
  }

  const timeZone = orgZone(host.run);
  const localDate = (instant: Date) => new Date(Math.floor((instant.getTime() + offsetAt(timeZone, instant.getTime())) / MS_PER_DAY) * MS_PER_DAY);
  const evaluator = new Evaluator(registry, { record, globals, priorRecord, isNew: options.isNew }, { schema, localDate, now: new Date(nowMs()), treatBlanksAsZeroes: f.formulaTreatBlanksAs === 'BlankAsZero', flow: options.flow });
  let result: FormulaValue;
  try {
    result = evaluator.evaluate(ast);
  } catch (err) {
    if (err instanceof FormulaError && RUNTIME_ERROR.test(err.message)) return { result: null, failed: true, scale: build.scale };
    if (err instanceof ApexException) throw err;
    throw new NotImplementedError(`${what}: ${(err as Error).message}`, host.loc);
  }
  return { result, failed: false, scale: build.scale, wholeAfterQuotient: evaluator.wholeAfterQuotient };
}

function place(host: FormulaHost, src: FormulaSource, what: string, parts: string[], record: FormulaRecord, build: Build, prefix: string | undefined, depth: number): void {
  let at: FormulaSource | undefined = src;
  let describe = src.describe;
  let target = record;
  for (const [i, part] of parts.slice(0, -1).entries()) {
    const lookup = findRelationship(describe, part.split(':')[0]!);
    if (!lookup) throw new NotImplementedError(`${what}: ${parts.join('.')}, as the schema has no relationship ${describe.name}.${part}`, host.loc, 'project-data');
    at = at?.parent(lookup);
    const single = part.includes(':') ? part.split(':')[1]! : lookup.referenceTo?.length === 1 ? lookup.referenceTo[0]! : undefined;
    if (!single) build.varies = true;
    const parentDescribe = (single ? host.run.host.sobject(single) : undefined) ?? at?.describe;
    if (!parentDescribe) throw new NotImplementedError(`${what}: ${parts.join('.')}, through a lookup to several types`, host.loc);
    describe = parentDescribe;
    if (build.schema) build.schema[[...(prefix ? [prefix] : []), ...parts.slice(0, i + 1)].join('.')] ??= schemaOf(describe);
    const next = target[part];
    target = next !== undefined && next !== null && typeof next === 'object' && !(next instanceof Date) ? (next as FormulaRecord) : (target[part] = {});
  }
  const name = parts[parts.length - 1]!;
  const field = findField(describe, name);
  if (!field) throw new NotImplementedError(`${what}: ${parts.join('.')}, which the schema does not list`, host.loc, 'project-data');
  if (build.flow && field.type === 'address') throw new NotImplementedError(`${what}: ${parts.join('.')}, a compound address`, host.loc);
  if (at?.readWhenReached) {
    const source = at;
    Object.defineProperty(target, name, { enumerable: true, get: () => toFormula(host, source.stored(field)) });
    return;
  }
  const value = at ? fieldValue(host, at, field, depth + 1) : null;
  if (value?.t === 'Decimal') build.scale = Math.max(build.scale, value.v.scale);
  const read = at ? toFormula(host, value) : null;
  target[name] = !build.flow && field.type === 'percent' && !field.formula && typeof read === 'number' ? read / 100 : read;
}

function sourceRecord(host: FormulaHost, what: string, name: string, src: FormulaSource, fields: string[], build: Build, depth: number): FormulaRecord {
  if (build.schema) build.schema[name] ??= schemaOf(src.describe);
  const out: FormulaRecord = {};
  for (const path of fields) place(host, src, what, path.split('.').slice(1), out, build, name, depth);
  return out;
}

function labelsRecord(host: FormulaHost, what: string, paths: string[], namespace?: string): FormulaRecord {
  const out: FormulaRecord = {};
  for (const path of paths) {
    const name = path.split('.')[1]!;
    const value = (namespace ? host.program.customLabel(`${namespace}.${name}`) : undefined) ?? host.program.customLabel(name);
    if (value === undefined) throw new NotImplementedError(`${what}: ${path}, which the project's source lacks`, host.loc, 'project-data');
    out[name] = value;
  }
  return out;
}

function globalRecord(host: FormulaHost, what: string, name: string, fields: string[], build: Build, depth: number): FormulaRecord {
  if (name.toLowerCase() !== '$user') throw new NotImplementedError(`${what}: ${name}`, host.loc);
  const known: Record<string, () => string> = {
    id: () => runningUserId(host.run),
    timezonesidkey: () => runningTimeZone(host.run, host.loc),
    localesidkey: () => runningLocale(host.run, host.loc),
    languagelocalekey: () => runningLanguage(host.run, host.loc),
  };
  const userDescribe = host.run.host.sobject('User');
  if (build.schema && userDescribe) build.schema[name] ??= schemaOf(userDescribe);
  const out: FormulaRecord = {};
  const user = byId(host, { t: 'String', v: runningUserId(host.run) });
  for (const path of fields) {
    const parts = path.split('.').slice(1);
    const setting = parts.length === 1 ? known[parts[0]!.toLowerCase()] : undefined;
    if (setting) {
      out[parts[0]!] = setting();
      continue;
    }
    if (!user) throw new NotImplementedError(`${what}: ${path}, as the run has no record of the running user. Name it with --user-name`, host.loc);
    place(host, user, what, parts, out, build, name, depth);
  }
  return out;
}

function setupRecord(host: FormulaHost, what: string, paths: string[], build: Build): FormulaRecord {
  const out: FormulaRecord = {};
  for (const path of paths) {
    const [, type, name, ...rest] = path.split('.');
    const describe = type ? host.run.host.sobject(type) : undefined;
    const field = describe && name ? findField(describe, name) : undefined;
    if (!describe || !field || rest.length) throw new NotImplementedError(`${what}: ${path}, which the schema does not list as a field of a custom setting`, host.loc, 'project-data');
    if (!describe.customSetting || !findField(describe, 'SetupOwnerId')) throw new NotImplementedError(`${what}: ${path}, as ${describe.name} is no hierarchy custom setting`, host.loc);
    if (build.schema) build.schema[`$Setup.${type}`] ??= schemaOf(describe);
    const setting = (out[type!] ??= {}) as FormulaRecord;
    setting[name!] = toFormula(host, hierarchySettingValue(host.run, describe, field, runningUserId(host.run)));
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

function toFormula(host: FormulaHost, v: Value): FormulaValue {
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
      if (isAddress(v)) return geolocationOf(host, v);
      const t = temporalOf(v);
      if (t?.kind === 'Date') return new Date(t.key * MS_PER_DAY);
      if (t?.kind === 'Datetime') return markDateTime(new Date(t.key));
      if (t?.kind === 'Time') return { timeInMillis: t.key };
      throw new NotImplementedError(`a formula reading a ${v.v.type.name}`, host.loc);
    }
  }
}

function geolocationOf(host: FormulaHost, address: Value): FormulaValue {
  const parts = new Map(addressMembers(address));
  return { latitude: toFormula(host, parts.get('latitude') ?? null) as number, longitude: toFormula(host, parts.get('longitude') ?? null) as number };
}

const TEXT = new Set(['string', 'textarea', 'picklist', 'multipicklist', 'combobox', 'phone', 'email', 'url', 'encryptedstring', 'id', 'reference']);

function fromFormula(host: FormulaHost, what: string, f: FieldDescribe, r: FormulaValue, keepScale: number | undefined): Value {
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
  throw new NotImplementedError(`${what}: a ${typeof r} result for a ${f.type} field`, host.loc);
}

function withoutTrailingZeros(d: Decimal, keep: number): Decimal {
  let { unscaled, scale } = d;
  while (scale > keep && unscaled % 10n === 0n) {
    unscaled /= 10n;
    scale--;
  }
  return new Decimal(unscaled, scale);
}
