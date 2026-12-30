// Flow runner: the formulas and text templates a flow defines, as readers of their value (case dml/172).

import { childText, type FlowElement, type FlowFormula, type FlowTextTemplate, type FlowVariable } from '@napex/schema';
import { Decimal, FLOW_FORMULA_GLOBALS, MS_PER_DAY, temporalOf, findField, getField, findRelationship, sobjectOf, string, type ApexObject, type FieldDescribe, type FlowFormula as EvaluatedFormula, type FlowFormulaType, type RecordFlowRow, type SObjectDescribe } from '@napex/apex-model';
import { formatPattern, formatScaled, setScale } from '@napex/apex-values';
import type { Build, Frame, Read } from '../running/compiled.ts';
import { flowGap } from '../running/gap.ts';
import { compileCreatedId, compileFailedCreatorName } from './created-id.ts';

export function named<T extends { name: string }>(table: ReadonlyMap<string, T>, name: string): T | undefined {
  return table.get(name) ?? [...table.values()].find((x) => x.name.toLowerCase() === name.toLowerCase());
}

export function elementNamed(b: Build, name: string): FlowElement | undefined {
  const lower = name.toLowerCase();
  return [...b.def.elements.values()].find((e) => e.name.toLowerCase() === lower);
}

export const MERGE_FIELD = /\{!\s*([^}]*?)\s*\}/g;

export function compileFormula(b: Build, element: string, formula: FlowFormula): Read {
  const type = RESULT_TYPE[formula.dataType];
  const { lookups, variableReads, createdIdReads, readsRecord, hasCase, hasBegins } = lookupsRead(b, element, formula);
  const failedCreatorName = compileFailedCreatorName(b, hasCase ? [...createdIdReads.keys()] : []);
  return (fr) => {
    const what = `flow ${fr.flow.def.name}.${element}, formula ${formula.name}`;
    const failed = failedCreatorName(fr);
    if (failed) throw flowGap(fr, element, `formula ${formula.name} with a CASE and the record that ${failed} failed to create`);
    const held = heldValues(fr, variableReads, createdIdReads);
    const blank = hasBegins ? [...variableReads.keys()].find((name) => held[name]?.type === 'string' && !held[name].value()?.v) : undefined;
    if (blank) throw flowGap(fr, element, `formula ${formula.name} with BEGINS and ${blank}, which holds no text`);
    if (lookups.length && type) {
      const elements: Record<string, { object: SObjectDescribe; record?: ApexObject }> = {};
      for (const l of lookups) {
        const held = fr.slots[l.slot]!;
        if (held !== null && held.t !== 'Ref') throw flowGap(fr, element, `formula ${formula.name} reading ${l.name}, which holds more than one record`);
        const object = held ? sobjectOf(held.v)!.describe : fr.host.sobject(l.object);
        if (!object) throw flowGap(fr, element, `formula ${formula.name} reading ${l.name}, an object the schema does not list`);
        elements[l.name.toLowerCase()] = { object, ...(held && { record: held.v }) };
      }
      const own = fr.record && sobjectOf(fr.record)?.describe;
      const object = own ?? Object.values(elements)[0]!.object;
      return fr.host.evaluateFormula({ object, expression: atItsScale(formula), type, formulas: formulasOf(fr.flow.def.formulas), held, elements, ...(own && { record: fr.record! }), ...(fr.prior && { prior: fr.prior }), what });
    }
    const object = fr.record && sobjectOf(fr.record)?.describe;
    if (!type || (readsRecord && !object)) throw flowGap(fr, element, `formula ${formula.name} ${!type ? `of data type ${formula.dataType}` : 'in a flow that runs for no record'}`);
    return fr.host.evaluateFormula({ ...(object && { object }), expression: atItsScale(formula), type, formulas: formulasOf(fr.flow.def.formulas), held, ...(fr.record && { record: fr.record }), ...(fr.prior && { prior: fr.prior }), what });
  };
}

type Held = NonNullable<EvaluatedFormula['held']>;

type HeldRead = (fr: Frame) => Held[string] | undefined;

const textHeld = (text: () => string): Held[string] => ({ type: 'string', value: () => string(text()) });

const textRead = (slot: number): HeldRead => (fr) => {
  const v = fr.slots[slot]!;
  return v === null || v.t === 'String' ? textHeld(() => v?.v ?? '') : undefined;
};

const valueRead = (slot: number, type: FlowFormulaType): HeldRead => (fr) => ({ type, value: () => fr.slots[slot]! });

const READABLE: Readonly<Record<string, { type: FlowFormulaType; results: readonly string[] }>> = {
  Number: { type: 'number', results: ['Number', 'String'] },
  Date: { type: 'date', results: ['DateTime'] },
};

function compileVariableRead(b: Build, result: string, lower: string): HeldRead | undefined {
  const variable = [...b.def.variables.values()].find((v) => v.name.toLowerCase() === lower);
  if (!variable || variable.isCollection) return undefined;
  if (variable.dataType === 'String') return textRead(b.slotNamed(lower)!);
  const readable = READABLE[variable.dataType];
  return readable?.results.includes(result) ? valueRead(b.slotNamed(lower)!, readable.type) : undefined;
}

function compileItemRead(b: Build, element: string, formula: FlowFormula, lower: string): HeldRead | undefined {
  const loop = [...b.def.elements.values()].find((e) => e.kind === 'loops' && e.name.toLowerCase() === lower);
  const collection = loop && childText(loop.node, 'collectionReference');
  const items = collection ? named(b.def.variables, collection) : undefined;
  if (formula.dataType !== 'String' || !items?.isCollection || items.dataType !== 'String') return undefined;
  const read = textRead(b.slotOf(loop!.name));
  const position = b.slotOf(`$position:${loop!.name}`);
  return (fr) => {
    if (!fr.slots[position]) throw flowGap(fr, element, `formula ${formula.name} reading ${loop!.name} outside its loop`);
    return read(fr);
  };
}

function heldValues(fr: Frame, variableReads: ReadonlyMap<string, HeldRead>, createdIdReads: ReadonlyMap<string, Read>): Held {
  const variables = [...variableReads].flatMap(([name, read]): [string, Held[string]][] => {
    const held = read(fr);
    return held ? [[name, held]] : [];
  });
  const created = [...createdIdReads].map(([name, read]) => [name, textHeld(() => { const id = read(fr); return id === null ? '' : fr.host.textOf(id); })] as const);
  return Object.fromEntries([...variables, ...created]);
}

function lookupsRead(b: Build, element: string, formula: FlowFormula): { lookups: { name: string; object: string; slot: number }[]; variableReads: Map<string, HeldRead>; createdIdReads: Map<string, Read>; readsRecord: boolean; hasCase: boolean; hasBegins: boolean } {
  const heads = new Set<string>();
  const variableReads = new Map<string, HeldRead>();
  const createdIdReads = new Map<string, Read>();
  let readsRecord = false;
  let hasCase = false;
  let hasBegins = false;
  const unread = (ref: string) => void b.gap(element, `formula ${formula.name} reading ${ref}`);
  const scan = (reading: FlowFormula, seen: readonly string[]): void => {
    hasCase ||= /\bCASE\s*\(/i.test(reading.expression);
    hasBegins ||= /\bBEGINS\s*\(/i.test(reading.expression);
    for (const m of reading.expression.matchAll(MERGE_FIELD)) {
      const [head, ...path] = m[1]!.split('.');
      const lower = head!.toLowerCase();
      const other = path.length === 0 ? named(b.def.formulas, head!) : undefined;
      if (other) {
        if (!seen.includes(lower)) scan(other, [...seen, lower]);
      } else if (lower.startsWith('$record')) readsRecord = true;
      else if (lower.startsWith('$')) {
        if (!FLOW_FORMULA_GLOBALS.has(lower) && !FLOW_FORMULA_GLOBALS.has(m[1]!.toLowerCase())) unread(m[1]!);
      } else if (path.length) {
        if (getRecordsNamed(b, lower)) heads.add(lower);
        else unread(m[1]!);
      }
      else {
        const held = compileVariableRead(b, reading.dataType, lower) ?? compileItemRead(b, element, reading, lower);
        const createdId = held ? undefined : compileCreatedId(b, element, lower);
        if (held) variableReads.set(lower, held);
        else if (createdId) createdIdReads.set(lower, createdId);
        else unread(m[1]!);
      }
    }
  };
  scan(formula, [formula.name.toLowerCase()]);
  const lookups = [...heads].flatMap((lower) => {
    const el = getRecordsNamed(b, lower);
    const object = el && childText(el.node, 'object');
    const slot = el && b.slotNamed(lower);
    return el && object && slot !== undefined ? [{ name: el.name, object, slot }] : [];
  });
  return { lookups, variableReads, createdIdReads, readsRecord, hasCase, hasBegins };
}

export const getRecordsNamed = (b: Build, lower: string) => [...b.def.elements.values()].find((e) => e.kind === 'recordLookups' && e.name.toLowerCase() === lower);

const FIELD_RESULT_TYPE: Record<string, FlowFormulaType> = { boolean: 'boolean', double: 'number', int: 'number', long: 'number', currency: 'number', percent: 'number', date: 'date', datetime: 'datetime' };

interface Got {
  object: string;
  record: (fr: Frame) => ApexObject | null;
}

export function compileRelationshipRead(element: string, path: string, got?: Got): Read {
  const [head, ...parts] = path.split('.');
  const expression = `{!$Record.${parts.join('.')}}`;
  const triggering = head!.toLowerCase() === '$record';
  return (fr) => {
    const object = got ? fr.host.sobject(got.object) : fr.record && sobjectOf(fr.record)?.describe;
    if (!object) throw flowGap(fr, element, got ? `a relationship of ${head} (${path})` : `a relationship of $Record (${path}) in a flow that runs for no record`);
    let at = object;
    let field: FieldDescribe | undefined;
    for (const [i, segment] of parts.entries()) {
      const [part = '', as] = segment.split(':');
      field = i < parts.length - 1 ? findRelationship(at, part) : findField(at, part);
      const targets = field?.referenceTo ?? [];
      const target = as === undefined ? (targets.length === 1 ? targets[0] : undefined) : targets.find((t) => t.toLowerCase() === as.toLowerCase());
      const next = i < parts.length - 1 && target ? fr.host.sobject(target) : undefined;
      if (!field || (i < parts.length - 1 && !next)) throw flowGap(fr, element, `a relationship of ${head} (${path})`);
      if (next) at = next;
    }
    const type = FIELD_RESULT_TYPE[field!.type.toLowerCase()] ?? 'string';
    if (!triggering && path.includes(':')) throw flowGap(fr, element, `a polymorphic lookup of ${head} (${path})`);
    if (type === 'boolean' && parts.length > 3) throw flowGap(fr, element, `a checkbox across three lookups of ${head} (${path})`);
    const record = got ? got.record(fr) : fr.record!;
    if (!record) return null;
    const what = `flow ${fr.flow.def.name}.${element}, ${path}`;
    const reached = () => fr.host.evaluateFormula({ object, expression: `{!$Record.${[...parts.slice(0, -1), 'Id'].join('.')}}`, type: 'string', record, what });
    if (type === 'boolean' && parts.length > 1 && reached() === null) return null;
    return fr.host.evaluateFormula({ object, expression, type, record, what });
  };
}

export function compilePriorRelationshipRead(b: Build, element: string, path: string): Read {
  const { object } = b.def.start;
  if (!object || path.includes(':')) return b.gap(element, `a relationship of $Record__Prior (${path})`);
  const record = (fr: Frame) => {
    const gap = (detail: string) => flowGap(fr, element, `a relationship of $Record__Prior (${path}) ${detail}`);
    if (!fr.prior) throw gap('in a save that makes the record');
    if (fr.savedBeside && parentAmong(fr, object, fr.prior, path, fr.savedBeside)) throw gap('after a save that saves that parent too');
    return fr.prior;
  };
  return compileRelationshipRead(element, path, { object, record });
}

function parentAmong(fr: Frame, name: string, record: ApexObject, path: string, rows: readonly RecordFlowRow[]): boolean {
  const object = fr.host.sobject(name);
  if (!object) return false;
  const own = findField(object, 'Id')!;
  const saved = new Set(rows.map((r) => (getField(sobjectOf(r.record)!, own) as { v: string } | null)?.v));
  const lookups = path.split('.').slice(1, -1);
  return lookups.some((_, i) => {
    const id = fr.host.evaluateFormula({ object, expression: `{!$Record.${[...lookups.slice(0, i + 1), 'Id'].join('.')}}`, type: 'string', record, what: `flow ${fr.flow.def.name}, ${path}` });
    return id !== null && saved.has((id as { v: string }).v);
  });
}

export const isNumberFormula = (f: FlowFormula): boolean => f.dataType === 'Number' || f.dataType === 'Currency';

const atItsScale = (f: FlowFormula): string => (isNumberFormula(f) && f.scale !== undefined ? `ROUND(${f.expression}, ${f.scale})` : f.expression);

const formulasOf = (formulas: ReadonlyMap<string, FlowFormula>): Record<string, string> => Object.fromEntries([...formulas.values()].map((f) => [f.name.toLowerCase(), atItsScale(f)]));

const RESULT_TYPE: Record<string, FlowFormulaType> = { String: 'string', Boolean: 'boolean', Number: 'number', Currency: 'number', Date: 'date', DateTime: 'datetime' };

const TEMPLATE_DATES: Readonly<Record<string, string>> = { en_US: 'MMMM d, yyyy', da_DK: 'd. MMMM yyyy' };

function dateText(fr: Frame, element: string, days: number): string {
  const user = fr.host.userLocale();
  const pattern = user.language === 'en_US' ? TEMPLATE_DATES[user.locale] : undefined;
  if (!pattern) throw flowGap(fr, element, `a Date in a text template, for a user of the locale ${user.locale} and the language ${user.language}`);
  return formatPattern(pattern, days * MS_PER_DAY, 'GMT', user, fr.host.loc);
}

const plain = (text: string): string => (text.includes('.') ? text.replace(/\.?0+$/, '') : text);

function variableText(fr: Frame, element: string, v: FlowVariable, d: Decimal): string {
  const gap = (detail: string) => flowGap(fr, element, `the variable ${v.name} in a text template, ${detail}`);
  if (v.dataType !== 'Number') throw gap(`a ${v.dataType}`);
  if (v.scale === undefined) throw gap('a number with no scale');
  const { unscaled } = setScale(d, v.scale, 'HALF_UP');
  if (unscaled !== setScale(d, v.scale, 'HALF_EVEN').unscaled) throw gap('a number halfway between two of its scale');
  const text = formatScaled(d, v.scale, 'en_US', fr.host.loc);
  const { locale } = fr.host.userLocale();
  if (locale !== 'en_US' && /[.,]/.test(text)) throw gap(`for a user of the locale ${locale}`);
  return text;
}

export function compileTemplate(b: Build, element: string, template: FlowTextTemplate, readRef: (b: Build, element: string, name: string) => Read): Read {
  const parts: (string | { read: Read; variable: FlowVariable | undefined; ofParent: boolean })[] = [];
  let at = 0;
  for (const m of template.text.matchAll(MERGE_FIELD)) {
    parts.push(template.text.slice(at, m.index));
    parts.push({ read: readRef(b, element, m[1]!), variable: named(b.def.variables, m[1]!), ofParent: m[1]!.split('.').length > 2 });
    at = m.index + m[0].length;
  }
  parts.push(template.text.slice(at));
  return (fr) =>
    string(
      parts
        .map((p) => {
          if (typeof p === 'string') return p;
          const v = p.read(fr);
          if (p.variable && v?.t === 'Decimal') return variableText(fr, element, p.variable, v.v);
          if (v?.t === 'Decimal' && v.v.scale < 0) throw flowGap(fr, element, 'a number with a negative scale in a text template');
          if (v === null) return '';
          if (p.ofParent && v.t === 'Decimal' && Math.abs(v.v.toNumber()) >= 1000) throw flowGap(fr, element, 'a number of a thousand or more of a parent record in a text template');
          const t = temporalOf(v);
          if (t?.kind === 'Date') return dateText(fr, element, t.key);
          return v.t === 'Decimal' ? plain(v.v.toString()) : fr.host.textOf(v);
        })
        .join(''),
    );
}
