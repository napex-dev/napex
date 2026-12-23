// Save check: duplicate rules (docs/explanation/design/saves.md, case dml/145). A blocking rule whose matching rule finds another record refuses the save with its alert text; what is not recorded or built stops the save.

import { NotImplementedError, dayNumber, findField, parseFilterLogic, temporalOf, type DuplicateRule, type MatchingRule, type SObjectDescribe, type Value } from '@napex/plugin-api';
import type { StoredFields } from './order-of-execution/stored-row.ts';
import type { RowError } from './order-of-execution/index.ts';
import type { SaveCheck } from './save-checks.ts';

/** What a Datacloud.DuplicateResult reports: the rule, and each matching rule's records. */
export interface DuplicateFound {
  rule: string;
  entityType: string;
  allowSave: boolean;
  /** Null for a rule FindDuplicates reports that found nothing. */
  message: string | null;
  /** `standard` marks the standard Contact rule's, whose match records hold the fields of its own list (case soql/318). */
  matches: { rule: string; entityType: string; ids: string[]; standard?: true }[];
  /** Set by FindDuplicates, whose match records hold the record's name besides its Id. */
  listed?: true;
}

type Item = MatchingRule['items'][number];

/** A value as exact matching compares it: text without regard to case or the spaces around it (`C-1` matches `c-1` and ` C-1 `; cases dml/145, 149). */
function exactKey(v: Value): string | null {
  if (v === null) return null;
  if (v.t === 'String') return v.v.trim() === '' ? null : v.v.trim().toLowerCase();
  if (v.t === 'Decimal') return String(v.v.toNumber());
  if (v.t === 'Integer' || v.t === 'Long' || v.t === 'Double' || v.t === 'Boolean') return String(v.v);
  return null;
}

/** Whether one item of a matching rule finds the two records alike. A blank matches a blank only where the item allows it. */
function itemMatches(item: Item, a: StoredFields, b: StoredFields, gap: (feature: string) => NotImplementedError): boolean {
  if (item.method !== 'Exact') throw gap(`the fuzzy matching method ${item.method} on ${item.field}`);
  const x = exactKey(a.get(item.field.toLowerCase())?.value ?? null);
  const y = exactKey(b.get(item.field.toLowerCase())?.value ?? null);
  if (x === null || y === null) return x === y && item.blank === 'NullAllowed';
  return x === y;
}

/**
 * Whether `count` items hold together, as a test of what each item says. Without a filter logic every item must hold, and the first that
 * does not ends the check; with one, every item it names is evaluated.
 */
function combined(logic: string | undefined, count: number, gap: (feature: string) => NotImplementedError): (matched: (index: number) => boolean) => boolean {
  if (!logic) return (matched) => Array.from({ length: count }, (_, i) => i).every(matched);
  const parsed = parseFilterLogic(logic, count);
  if (!parsed) throw gap(`the filter logic ${logic}`);
  return (matched) => parsed<boolean>({ item: matched, not: (a) => !a, and: (a, b) => a && b, or: (a, b) => a || b });
}

/** The stored records a matching rule finds for the row, in the order they were stored. Rows of the same DML call do not see each other (case dml/145). */
function matchesOf(at: SaveCheck, target: SObjectDescribe, rule: MatchingRule, gap: (feature: string) => NotImplementedError): string[] {
  const ids: string[] = [];
  // A fuzzy method is not evaluated; it is named before any item is compared, so a short-circuit cannot pass over it.
  // A record to compare with exists (`hasRecords`), so these gaps do not wait for the loop.
  const fuzzy = rule.items.find((i) => i.method !== 'Exact');
  if (fuzzy) throw gap(`the fuzzy matching method ${fuzzy.method} on ${fuzzy.field} in the matching rule ${rule.name}`);
  if (!rule.items.length) throw gap(`the matching rule ${rule.name}, which has no items`);
  // The org refuses to deploy NOT in a matching rule's logic; a duplicate rule's filter takes it (case dml/357).
  if (/\bNOT\b/i.test(rule.filterLogic ?? '')) throw gap(`NOT in the filter logic of the matching rule ${rule.name}`);
  const alike = combined(rule.filterLogic, rule.items.length, gap);
  for (const other of at.store.records.rowsOf(target)) {
    const id = other.id;
    if (id === at.id || at.sameCall.has(id)) continue;
    if (alike((i) => itemMatches(rule.items[i]!, at.fields, other.fields, gap))) ids.push(id);
  }
  return ids;
}

function hasRecords(at: SaveCheck, object: string): boolean {
  const describe = at.ctx.sobject(object);
  if (!describe) return false;
  return at.store.records.rowsOf(describe).some((other) => other.id !== at.id && !at.sameCall.has(other.id));
}

type Condition = NonNullable<DuplicateRule['filter']>[number];

/** One condition on a text value, compared without regard to case. A blank is empty text: `LeadSource equals Web` fails on it and `notEqual Web` holds (cases dml/254, 306). */
function textCondition(c: Condition, v: string | null, gap: (feature: string) => NotImplementedError): boolean {
  const text = (v ?? '').toLowerCase();
  const want = c.value.toLowerCase();
  switch (c.operation) {
    case 'equals':
      return text === want;
    case 'notEqual':
      return text !== want;
    case 'startsWith':
      return v !== null && text.startsWith(want);
    case 'contains':
      return v !== null && text.includes(want);
    case 'notContain':
      if (v === null) throw gap(`${c.operation} on a blank ${c.field}`);
      return !text.includes(want);
    default:
      throw gap(`${c.operation} on the text field ${c.field}`);
  }
}

/** One condition on a number or a date: the four comparisons, false on a blank (case dml/306). Equality on them is not recorded. */
function orderCondition(c: Condition, v: number | null, bound: number, gap: (feature: string) => NotImplementedError): boolean {
  if (c.operation === 'equals' || c.operation === 'notEqual') throw gap(`${c.operation} on the non-text field ${c.field}`);
  if (v === null) return false;
  switch (c.operation) {
    case 'lessThan':
      return v < bound;
    case 'greaterThan':
      return v > bound;
    case 'lessOrEqual':
      return v <= bound;
    case 'greaterOrEqual':
      return v >= bound;
    default:
      throw gap(`${c.operation} on the non-text field ${c.field}`);
  }
}

/** `MM/DD/YYYY`, the date format the org takes in a filter value. */
function dateBound(c: Condition, gap: (feature: string) => NotImplementedError): number {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(c.value);
  if (!m) throw gap(`the date ${c.value} in a condition on ${c.field}`);
  return dayNumber(Number(m[3]), Number(m[1]), Number(m[2]));
}

/** Whether the saved record meets one condition of the rule's filter. */
function meetsCondition(at: SaveCheck, c: Condition, gap: (feature: string) => NotImplementedError): boolean {
  const v = at.fields.get(c.field.toLowerCase())?.value ?? null;
  if (v === null) {
    const type = findField(at.describe, c.field)?.type;
    if (type === 'int' || type === 'long' || type === 'double' || type === 'currency' || type === 'percent') return orderCondition(c, null, 0, gap);
    if (type === 'date') return orderCondition(c, null, dateBound(c, gap), gap);
  }
  if (v === null || v.t === 'String') return textCondition(c, v?.v ?? null, gap);
  if (v.t === 'Integer' || v.t === 'Double') return orderCondition(c, v.v, Number(c.value), gap);
  if (v.t === 'Long') return orderCondition(c, Number(v.v), Number(c.value), gap);
  if (v.t === 'Decimal') return orderCondition(c, v.v.toNumber(), Number(c.value), gap);
  const temporal = temporalOf(v);
  if (temporal?.kind === 'Date') return orderCondition(c, temporal.key, dateBound(c, gap), gap);
  throw gap(`a condition on ${c.field}, which is not a text, number or date field`);
}

/**
 * Whether the saved record meets the rule's conditions, combined by its filter logic or all of them; a record that does not is not checked, whatever is stored (cases dml/253, 254, 306).
 */
function meetsFilter(at: SaveCheck, rule: DuplicateRule, gap: (feature: string) => NotImplementedError): boolean {
  const filter = rule.filter ?? [];
  return combined(rule.filterLogic, filter.length, gap)((i) => meetsCondition(at, filter[i]!, gap));
}

/** Whether the rule's conditions leave the record out: FindDuplicates does not list such a rule (case soql/318). */
export function leavesOut(at: SaveCheck, rule: DuplicateRule): boolean {
  const gap = (feature: string) => new NotImplementedError(`duplicate rule ${at.describe.name}.${rule.name}: ${feature}`, at.ctx.loc);
  return !!rule.filter?.length && !rule.filtered && !meetsFilter(at, rule, gap);
}

/**
 * What one duplicate rule finds for the row: each matching rule's records, or nothing. With `every`, as Datacloud.FindDuplicates
 * reports it, a matching rule that finds none is listed too.
 */
export function found(at: SaveCheck, rule: DuplicateRule, every = false): DuplicateFound['matches'] {
  const gap = (feature: string) => new NotImplementedError(`duplicate rule ${at.describe.name}.${rule.name}: ${feature}`, at.ctx.loc);
  const out: DuplicateFound['matches'] = [];
  for (const use of rule.matchRules) {
    // With no other record to compare with, nothing can match, whatever the rule is.
    if (!hasRecords(at, use.object)) {
      if (every) out.push({ rule: use.name, entityType: use.object, ids: [] });
      continue;
    }
    if (rule.filtered) throw gap('conditions on which records it checks with an operation the schema does not know (within)');
    if (!meetsFilter(at, rule, gap)) return [];
    const target = at.ctx.sobject(use.object);
    if (use.mapped || !target || target.name !== at.describe.name) throw gap(`matching against ${use.object}`);
    const matching = target.matchingRules?.find((m) => m.name.toLowerCase() === use.name.toLowerCase());
    if (!matching) throw gap(`the matching rule ${use.name}, which is not in the source folders`);
    const ids = matchesOf(at, target, matching, gap);
    if (ids.length || every) out.push({ rule: matching.name, entityType: target.name, ids });
  }
  return out;
}

/** The error of the duplicate rule that finds the row a duplicate; rules run by their sort order. */
export function duplicateErrors(at: SaveCheck): RowError[] {
  const rules = at.describe.duplicateRules;
  if (!rules?.length) return [];
  const errors: RowError[] = [];
  for (const rule of [...rules].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))) {
    const matches = found(at, rule);
    if (!matches.length) continue;
    const gap = (feature: string) => new NotImplementedError(`duplicate rule ${at.describe.name}.${rule.name}: ${feature}`, at.ctx.loc);
    // An update that leaves every matched field as it was is not checked: a stored duplicate can be renamed (case dml/149).
    if (at.prior && !changesMatchedField(at, rule)) continue;
    const action = at.insert ? rule.onInsert : rule.onUpdate;
    const alerts = (at.insert ? rule.operationsOnInsert : rule.operationsOnUpdate)?.includes('Alert') ?? false;
    if (action !== 'Block' && action !== 'Allow') throw gap(`the action ${action} on a duplicate`);
    // A blocking rule refuses whatever DuplicateRuleHeader.allowSave says (case dml/145). A rule that allows the save with an alert
    // refuses it too, unless allowSave is true; one that only reports lets it through (case dml/149).
    if (action === 'Allow' && (!alerts || at.options?.allowSave)) continue;
    if (errors.length) throw gap('a second duplicate rule finding the same record a duplicate');
    const message = rule.alertText ?? '';
    errors.push({ code: 'DUPLICATES_DETECTED', message, fields: [], duplicate: { rule: rule.name, entityType: at.describe.name, allowSave: action === 'Allow', message, matches } });
  }
  return errors;
}

function changesMatchedField(at: SaveCheck, rule: DuplicateRule): boolean {
  const fields = rule.matchRules.flatMap((use) => at.describe.matchingRules?.find((m) => m.name.toLowerCase() === use.name.toLowerCase())?.items ?? []);
  // A change of case alone is a change: the rule then finds the other record (case dml/149).
  const raw = (v: Value | undefined) => (v === null || v === undefined ? null : at.ctx.toString(v));
  return fields.some((item) => raw(at.fields.get(item.field.toLowerCase())?.value) !== raw(at.prior!.fields.get(item.field.toLowerCase())?.value));
}
