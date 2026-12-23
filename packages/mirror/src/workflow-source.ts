// Workflow rules and field updates from source: the `<rules>` and `<fieldUpdates>` of an object's `workflows/<Object>.workflow-meta.xml`, which the workflow rules phase runs (docs/explanation/design/saves.md, cases workflow/*).

import type { WorkflowFieldUpdate, WorkflowRule, WorkflowTask } from '@napex/plugin-api';
import { compact } from './format.ts';
import type { SwitchedOff } from './layering.ts';
import { qualify } from './namespace.ts';
import { ruleName } from './rules.ts';
import type { SourceTree } from './source-tree.ts';
import { childText, childrenNamed, type XmlNode } from './xml.ts';

/** The workflow files of the tree: each object's file contents. */
function workflowFiles(tree: SourceTree): { object: string; xml: XmlNode }[] {
  return tree.files('workflow').map((file) => ({ object: file.name, xml: file.xml() }));
}

function ruleOf(rule: XmlNode, namespace?: string): WorkflowRule {
  const items = childrenNamed(rule, 'criteriaItems').map((i) => ({ field: childText(i, 'field') ?? '', operation: childText(i, 'operation') ?? '', value: childText(i, 'value') ?? '' }));
  return compact({
    name: ruleName(namespace, childText(rule, 'fullName') ?? ''),
    trigger: childText(rule, 'triggerType') ?? '',
    formula: childText(rule, 'formula'),
    items: items.length ? items : undefined,
    filter: childText(rule, 'booleanFilter'),
    actions: childrenNamed(rule, 'actions').map((a) => ({ type: childText(a, 'type') ?? '', name: ruleName(namespace, childText(a, 'name') ?? '') })),
    timed: childrenNamed(rule, 'workflowTimeTriggers').length ? (true as const) : undefined,
  } as WorkflowRule);
}

function fieldUpdateOf(update: XmlNode, namespace?: string): WorkflowFieldUpdate {
  return compact({
    name: ruleName(namespace, childText(update, 'fullName') ?? ''),
    field: childText(update, 'field') ?? '',
    operation: childText(update, 'operation') ?? '',
    literal: childText(update, 'literalValue'),
    formula: childText(update, 'formula'),
    lookup: childText(update, 'lookupValue') !== undefined ? { value: childText(update, 'lookupValue') ?? '', type: childText(update, 'lookupValueType') ?? '' } : undefined,
    reevaluate: childText(update, 'reevaluateOnChange') === 'true' ? (true as const) : undefined,
  } as WorkflowFieldUpdate);
}

const addTo = <T>(out: Map<string, T[]>, key: string, more: T[]) => {
  if (more.length) out.set(key, [...(out.get(key) ?? []), ...more]);
};

/** The active workflow rules of every `workflows` folder of the tree, by object; `off` hears of the inactive ones. */
export function workflowRulesUnder(tree: SourceTree, namespace: string | undefined, off: SwitchedOff): Map<string, WorkflowRule[]> {
  const out = new Map<string, WorkflowRule[]>();
  for (const { object, xml } of workflowFiles(tree)) {
    const name = qualify(namespace, object);
    addTo(out, name, childrenNamed(xml, 'rules').flatMap((r) => {
      if (childText(r, 'active') === 'true') return [ruleOf(r, namespace)];
      off(name, 'workflowRules', ruleName(namespace, childText(r, 'fullName') ?? ''));
      return [];
    }));
  }
  return out;
}

function taskOf(task: XmlNode, namespace?: string): WorkflowTask {
  const offset = childText(task, 'dueDateOffset');
  return compact({
    name: ruleName(namespace, childText(task, 'fullName') ?? ''),
    subject: childText(task, 'subject'),
    description: childText(task, 'description'),
    status: childText(task, 'status'),
    priority: childText(task, 'priority'),
    dueDateOffset: offset === undefined ? undefined : Number(offset),
    assignedToType: childText(task, 'assignedToType'),
    offsetFromField: childText(task, 'offsetFromField'),
  } as WorkflowTask);
}

/** The workflow tasks of every `workflows` folder of the tree, by object. */
export function workflowTasksUnder(tree: SourceTree, namespace?: string): Map<string, WorkflowTask[]> {
  const out = new Map<string, WorkflowTask[]>();
  for (const { object, xml } of workflowFiles(tree)) addTo(out, qualify(namespace, object), childrenNamed(xml, 'tasks').map((t) => taskOf(t, namespace)));
  return out;
}

/** The workflow field updates of every `workflows` folder of the tree, by object. */
export function workflowFieldUpdatesUnder(tree: SourceTree, namespace?: string): Map<string, WorkflowFieldUpdate[]> {
  const out = new Map<string, WorkflowFieldUpdate[]>();
  for (const { object, xml } of workflowFiles(tree)) addTo(out, qualify(namespace, object), childrenNamed(xml, 'fieldUpdates').map((u) => fieldUpdateOf(u, namespace)));
  return out;
}
