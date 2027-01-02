// Flow runner: what a flow reference stands for, from the flow's definition alone: the flow resource its first name names in any case of letters, and the path that is left. No two resources of a flow share a name (flow questions of #425).

import { childText, childrenNamed, type FlowDefinition, type FlowElement, type FlowFormula, type FlowTextTemplate, type FlowVariable, type XmlNode } from '@napex/schema';

interface FlowConstant {
  name: string;
  dataType: string;
  literal: XmlNode | undefined;
}

type ElementKind = 'loop item' | 'found records' | 'created id' | 'stored outputs' | 'success' | 'nothing stored' | 'unbuilt output';

export type FlowResource =
  | { kind: 'variable'; variable: FlowVariable }
  | { kind: 'constant'; constant: FlowConstant }
  | { kind: 'formula'; formula: FlowFormula }
  | { kind: 'template'; template: FlowTextTemplate }
  | { kind: 'outcome'; outcome: string }
  | { kind: ElementKind; element: FlowElement }
  | { kind: 'global'; global: string }
  | { kind: 'unknown' };

export interface Written {
  written: string;
  head: string;
  path: readonly string[];
}

export type FlowReference = FlowResource & Written;

const storesOutput = (el: FlowElement): boolean => childText(el.node, 'storeOutputAutomatically') === 'true';

const ELEMENT_KINDS: Readonly<Record<string, ((el: FlowElement) => ElementKind) | undefined>> = {
  loops: () => 'loop item',
  assignments: () => 'nothing stored',
  decisions: () => 'nothing stored',
  subflows: (el) => (storesOutput(el) ? 'stored outputs' : 'nothing stored'),
  actionCalls: (el) => (childText(el.node, 'actionType') !== 'apex' ? 'unbuilt output' : storesOutput(el) ? 'stored outputs' : 'success'),
  recordLookups: (el) => (!storesOutput(el) ? 'success' : childText(el.node, 'outputReference') === undefined ? 'found records' : 'unbuilt output'),
  recordCreates: (el) => (!storesOutput(el) ? 'success' : childText(el.node, 'inputReference') === undefined ? 'created id' : 'unbuilt output'),
  recordUpdates: () => 'success',
  recordDeletes: () => 'success',
};

export const kindOfElement = (el: FlowElement): ElementKind => ELEMENT_KINDS[el.kind]?.(el) ?? 'unbuilt output';

export const findsFirstRecord = (el: FlowElement): boolean => childText(el.node, 'getFirstRecordOnly') === 'true';

function resourcesOf(def: FlowDefinition): ReadonlyMap<string, FlowResource> {
  const found = new Map<string, FlowResource>();
  const add = (name: string | undefined, resource: FlowResource): void => {
    const key = name?.toLowerCase();
    if (key && !found.has(key)) found.set(key, resource);
  };
  for (const variable of def.variables.values()) add(variable.name, { kind: 'variable', variable });
  for (const node of childrenNamed(def.node, 'constants')) {
    const name = childText(node, 'name') ?? '';
    add(name, { kind: 'constant', constant: { name, dataType: childText(node, 'dataType') ?? '', literal: node.children.find((c) => c.name === 'value')?.children[0] } });
  }
  for (const formula of def.formulas.values()) add(formula.name, { kind: 'formula', formula });
  for (const template of def.textTemplates.values()) add(template.name, { kind: 'template', template });
  for (const rule of childrenNamed(def.node, 'decisions').flatMap((d) => childrenNamed(d, 'rules'))) {
    const outcome = childText(rule, 'name') ?? '';
    add(outcome, { kind: 'outcome', outcome });
  }
  for (const element of def.elements.values()) add(element.name, { kind: kindOfElement(element), element });
  return found;
}

const resources = new WeakMap<FlowDefinition, ReadonlyMap<string, FlowResource>>();

export function resolveReference(def: FlowDefinition, written: string): FlowReference {
  const [head = '', ...path] = written.split('.');
  const lower = head.toLowerCase();
  if (lower.startsWith('$')) return { kind: 'global', global: lower, written, head, path };
  let known = resources.get(def);
  if (!known) resources.set(def, (known = resourcesOf(def)));
  return { ...(known.get(lower) ?? { kind: 'unknown' }), written, head, path };
}

export const ofTriggeringRecord = (resource: FlowResource): boolean => resource.kind === 'global' && resource.global === '$record';

export function resourceNamed(def: FlowDefinition, name: string): FlowResource | undefined {
  const reference = resolveReference(def, name);
  return reference.path.length ? undefined : reference;
}

export function variableNamed(def: FlowDefinition, name: string): FlowVariable | undefined {
  const resource = resourceNamed(def, name);
  return resource?.kind === 'variable' ? resource.variable : undefined;
}

export const withPath = ({ head }: Written, ...path: string[]): Written => ({ written: [head, ...path].join('.'), head, path });
