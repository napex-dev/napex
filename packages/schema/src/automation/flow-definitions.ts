// Flow definitions from metadata files: a flow's parsed, read-only definition (elements, variables, formulas, text templates, start, status), parsed once per file and shared by every run (docs/explanation/design/language.md).

import { ruleName } from './rules.ts';
import type { SourceFile, SourceTree } from '../source/source-tree.ts';
import { childFlag as flag, childText, childrenNamed, type XmlNode } from '../source/xml.ts';

export interface FlowVariable {
  name: string;
  dataType: string;
  isCollection: boolean;
  scale?: number;
  value?: XmlNode;
  isInput: boolean;
  isOutput: boolean;
  objectType?: string;
}

export interface FlowFormula {
  name: string;
  dataType: string;
  expression: string;
  scale?: number;
}

export interface FlowTextTemplate {
  name: string;
  text: string;
  plainText: boolean;
}

export interface FlowElement {
  kind: string;
  name: string;
  node: XmlNode;
}

interface FlowStart {
  object?: string;
  triggerType?: string;
  recordTriggerType?: string;
  filterLogic?: string;
  filters: readonly XmlNode[];
  triggerOrder?: number;
  connector?: string;
  node: XmlNode;
}

export interface FlowDefinition {
  name: string;
  label?: string;
  apiVersion?: string;
  processType?: string;
  status: string;
  start: FlowStart;
  elements: ReadonlyMap<string, FlowElement>;
  variables: ReadonlyMap<string, FlowVariable>;
  formulas: ReadonlyMap<string, FlowFormula>;
  textTemplates: ReadonlyMap<string, FlowTextTemplate>;
  node: XmlNode;
}

const NOT_ELEMENTS = new Set(['variables', 'formulas', 'textTemplates', 'constants', 'start', 'processMetadataValues', 'environments', 'description', 'interviewLabel', 'label', 'processType', 'status', 'apiVersion', 'runInMode', 'triggerOrderHint', 'fullName', 'startElementReference', 'sourceTemplate', 'migratedFromWorkflowRuleName', 'isTemplate', 'isOverridable', 'overriddenFlow', 'urls', 'sourceBuilder']);

export function processFact(flow: FlowDefinition, name: string): string | undefined {
  const fact = childrenNamed(flow.node, 'processMetadataValues').find((m) => childText(m, 'name') === name);
  return fact?.children.find((c) => c.name === 'value')?.children[0]?.text;
}

function deepFreeze<T extends object>(o: T): T {
  Object.freeze(o);
  for (const v of Object.values(o)) if (v && typeof v === 'object' && !Object.isFrozen(v)) deepFreeze(v);
  return o;
}

const INPUT_MODE = 'inputConfiguratorMode';
const MODES_READ_AS_THE_VALUE = new Set(['Custom', 'Resource']);

function withInputModesRead(node: XmlNode): XmlNode {
  const modes = node.children.filter((c) => c.name === INPUT_MODE && !MODES_READ_AS_THE_VALUE.has(c.text.trim()));
  return { ...node, children: [...modes, ...node.children.filter((c) => c.name !== INPUT_MODE).map(withInputModesRead)] };
}

export function parseFlowDefinition(written: XmlNode, name: string): FlowDefinition {
  const xml = withInputModesRead(written);
  const start = xml.children.find((c) => c.name === 'start');
  const order = childText(xml, 'triggerOrder') ?? (start && childText(start, 'flowTriggerOrder'));
  const elements = new Map<string, FlowElement>();
  for (const c of xml.children) {
    const elementName = childText(c, 'name');
    if (!NOT_ELEMENTS.has(c.name) && elementName && c.children.length) elements.set(elementName, { kind: c.name, name: elementName, node: c });
  }
  const named = <T>(kind: string, build: (n: XmlNode, name: string) => T): Map<string, T> => {
    const byName = new Map<string, T>();
    for (const n of childrenNamed(xml, kind)) {
      const nm = childText(n, 'name');
      if (nm) byName.set(nm, build(n, nm));
    }
    return byName;
  };
  const filters = start ? childrenNamed(start, 'filters') : [];
  const def: FlowDefinition = {
    name,
    ...(childText(xml, 'label') !== undefined && { label: childText(xml, 'label')! }),
    ...(childText(xml, 'apiVersion') !== undefined && { apiVersion: childText(xml, 'apiVersion')! }),
    ...(childText(xml, 'processType') !== undefined && { processType: childText(xml, 'processType')! }),
    status: childText(xml, 'status') ?? '',
    start: {
      ...(start && childText(start, 'object') !== undefined && { object: childText(start, 'object')! }),
      ...(start && childText(start, 'triggerType') !== undefined && { triggerType: childText(start, 'triggerType')! }),
      ...(start && childText(start, 'recordTriggerType') !== undefined && { recordTriggerType: childText(start, 'recordTriggerType')! }),
      ...(start && childText(start, 'filterLogic') !== undefined && { filterLogic: childText(start, 'filterLogic')! }),
      filters,
      ...(order !== undefined && order !== '' && { triggerOrder: Number(order) }),
      ...(start && { connector: childText(start.children.find((c) => c.name === 'connector') ?? start, 'targetReference') }),
      node: start ?? { name: 'start', attrs: {}, children: [], text: '' },
    },
    elements,
    variables: named('variables', (n, nm) => ({ name: nm, dataType: childText(n, 'dataType') ?? '', isCollection: flag(n, 'isCollection'), isInput: flag(n, 'isInput'), isOutput: flag(n, 'isOutput'), ...(n.children.some((c) => c.name === 'value') && { value: n.children.find((c) => c.name === 'value')! }), ...(childText(n, 'objectType') !== undefined && { objectType: childText(n, 'objectType')! }), ...(childText(n, 'scale') !== undefined && { scale: Number(childText(n, 'scale')) }) })),
    formulas: named('formulas', (n, nm) => ({ name: nm, dataType: childText(n, 'dataType') ?? '', expression: childText(n, 'expression') ?? '', ...(childText(n, 'scale') !== undefined && { scale: Number(childText(n, 'scale')) }) })),
    textTemplates: named('textTemplates', (n, nm) => ({ name: nm, text: childText(n, 'text') ?? '', plainText: flag(n, 'isViewedAsPlainText') })),
    node: xml,
  };
  return deepFreeze(def);
}

const parsed = new Map<string, { stamp: string; flow: FlowDefinition }>();

export function flowDefinitionsUnder(tree: SourceTree, namespace?: string): Map<string, FlowDefinition> {
  const out = new Map<string, FlowDefinition>();
  const build = (file: SourceFile) => {
    const xml = file.xml();
    return parseFlowDefinition(xml, ruleName(namespace, childText(xml, 'fullName') ?? file.name));
  };
  for (const file of tree.files('flow')) {
    const state = file.stamp();
    const stamp = state === undefined ? undefined : `${namespace ?? ''}|${state}`;
    let hit = stamp === undefined ? undefined : parsed.get(file.path);
    if (!hit || hit.stamp !== stamp) {
      hit = { stamp: stamp ?? '', flow: build(file) };
      if (stamp !== undefined) parsed.set(file.path, hit);
    }
    out.set(hit.flow.name.toLowerCase(), hit.flow);
  }
  return out;
}
