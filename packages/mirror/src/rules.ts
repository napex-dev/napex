// Validation rules, duplicate rules and matching rules from metadata files (docs/explanation/design/project.md), in source format or a retrieve's.

import type { DuplicateRule, MatchingRule, ValidationRule } from '@napex/plugin-api';
import { compact, type SObjectSchema } from './format.ts';
import type { SwitchedOff } from './layering.ts';
import { qualify, qualifyFormula } from './namespace.ts';
import type { SourceFile, SourceTree } from './source-tree.ts';
import { childText, childrenNamed, type XmlNode } from './xml.ts';

type DuplicateAndMatching = Pick<SObjectSchema, 'duplicateRules' | 'matchingRules'>;

/** A rule's name under a package's namespace: `ns__Name`. */
export const ruleName = (namespace: string | undefined, name: string) => (namespace && !name.includes('__') ? `${namespace}__${name}` : name);

/** Rules by name, the way the org lists them. */
export function byName<T extends { name: string }>(rules: T[]): T[] {
  return [...rules].sort((a, b) => (a.name.toLowerCase() < b.name.toLowerCase() ? -1 : a.name.toLowerCase() > b.name.toLowerCase() ? 1 : 0));
}

/** The active validation rules of the files of an object's `validationRules` folder; `off` hears the names of the inactive ones, which never run. */
export function validationRulesIn(files: readonly SourceFile[], namespace: string | undefined, off: (name: string) => void): ValidationRule[] {
  return byName(
    files.flatMap((file): ValidationRule[] => {
      const xml = file.xml();
      const name = ruleName(namespace, childText(xml, 'fullName') ?? file.name);
      if (childText(xml, 'active') !== 'true') {
        off(name);
        return [];
      }
      const field = childText(xml, 'errorDisplayField');
      return [compact({
        name,
        formula: qualifyFormula(namespace, childText(xml, 'errorConditionFormula') ?? '') ?? '',
        message: childText(xml, 'errorMessage') ?? '',
        field: field ? qualify(namespace, field) : undefined,
      } as ValidationRule)];
    }),
  );
}

const FILTER_OPERATIONS = ['equals', 'notEqual', 'startsWith', 'contains', 'notContain', 'lessThan', 'greaterThan', 'lessOrEqual', 'greaterOrEqual'];

/** The conditions of a rule's filter, by their sort order, when each is an operation the mirror knows and on the rule's own object (cases dml/253, 306); anything else is not kept. */
function filterItemsOf(filter: XmlNode, table: string): DuplicateRule['filter'] {
  const items = childrenNamed(filter, 'duplicateRuleFilterItems')
    .map((i) => ({ field: childText(i, 'field'), operation: childText(i, 'operation'), value: childText(i, 'value') ?? '', table: childText(i, 'table'), order: Number(childText(i, 'sortOrder') ?? 0) }))
    .sort((a, b) => a.order - b.order);
  if (!items.length || items.some((i) => !i.field || !FILTER_OPERATIONS.includes(i.operation ?? '') || i.table !== table)) return undefined;
  return items.map((i) => ({ field: i.field!, operation: i.operation as NonNullable<DuplicateRule['filter']>[number]['operation'], value: i.value }));
}

function duplicateRuleOf(xml: XmlNode, name: string, namespace?: string): DuplicateRule | undefined {
  if (childText(xml, 'isActive') !== 'true') return undefined;
  const filter = xml.children.find((c) => c.name === 'duplicateRuleFilter');
  const hasFilter = filter && filter.attrs['xsi:nil'] !== 'true' && filter.children.length > 0;
  const tables = childrenNamed(xml, 'duplicateRuleMatchRules').map((m) => childText(m, 'matchRuleSObjectType') ?? '');
  const items = hasFilter && tables.length === 1 ? filterItemsOf(filter, tables[0]!) : undefined;
  const sortOrder = childText(xml, 'sortOrder');
  return compact({
    name: ruleName(namespace, name),
    onInsert: childText(xml, 'actionOnInsert') ?? 'Allow',
    onUpdate: childText(xml, 'actionOnUpdate') ?? 'Allow',
    operationsOnInsert: childrenNamed(xml, 'operationsOnInsert').map((o) => o.text),
    operationsOnUpdate: childrenNamed(xml, 'operationsOnUpdate').map((o) => o.text),
    alertText: childText(xml, 'alertText'),
    sortOrder: sortOrder === undefined ? undefined : Number(sortOrder),
    filter: items?.map((i) => ({ ...i, field: qualify(namespace, i.field) })),
    filterLogic: items && filter ? childText(filter, 'booleanFilter') || undefined : undefined,
    filtered: hasFilter && !items ? true : undefined,
    matchRules: childrenNamed(xml, 'duplicateRuleMatchRules').map((m) => {
      const mapping = m.children.find((c) => c.name === 'objectMapping');
      return compact({
        object: qualify(namespace, childText(m, 'matchRuleSObjectType') ?? ''),
        name: ruleName(namespace, childText(m, 'matchingRule') ?? ''),
        mapped: mapping && mapping.children.length ? true : undefined,
      } as DuplicateRule['matchRules'][number]);
    }),
  } as DuplicateRule);
}

function matchingRuleOf(xml: XmlNode, namespace?: string): MatchingRule | undefined {
  if (childText(xml, 'ruleStatus') !== 'Active') return undefined;
  return compact({
    name: ruleName(namespace, childText(xml, 'fullName') ?? ''),
    label: childText(xml, 'label'),
    filterLogic: childText(xml, 'booleanFilter'),
    items: childrenNamed(xml, 'matchingRuleItems').map((i) =>
      compact({ field: qualify(namespace, childText(i, 'fieldName') ?? ''), method: childText(i, 'matchingMethod') ?? '', blank: childText(i, 'blankValueBehavior') }),
    ),
  } as MatchingRule);
}

/**
 * The active duplicate rules and matching rules of every `duplicateRules` and `matchingRules` folder of the tree, by object:
 * `<Object>.<Rule>.duplicateRule` holds one rule, `<Object>.matchingRule` the matching rules of an object. `off` hears of the inactive ones.
 */
export function duplicateRulesUnder(tree: SourceTree, namespace: string | undefined, off: SwitchedOff): Map<string, DuplicateAndMatching> {
  const out = new Map<string, DuplicateAndMatching>();
  const of = (object: string) => {
    const name = qualify(namespace, object);
    if (!out.has(name)) out.set(name, {});
    return out.get(name)!;
  };
  for (const file of tree.files('duplicateRule')) {
    const [object, name] = file.name.split('.');
    const rule = object && name ? duplicateRuleOf(file.xml(), name, namespace) : undefined;
    if (rule) of(object!).duplicateRules = byName([...(of(object!).duplicateRules ?? []), rule]);
    else if (object && name) off(qualify(namespace, object), 'duplicateRules', ruleName(namespace, name));
  }
  for (const file of tree.files('matchingRule')) {
    const object = file.name;
    if (!object) continue;
    const rules = childrenNamed(file.xml(), 'matchingRules').flatMap((m) => {
      const rule = matchingRuleOf(m, namespace);
      if (!rule) off(qualify(namespace, object), 'matchingRules', ruleName(namespace, childText(m, 'fullName') ?? ''));
      return rule ?? [];
    });
    if (rules.length) of(object).matchingRules = byName([...(of(object).matchingRules ?? []), ...rules]);
  }
  return out;
}

