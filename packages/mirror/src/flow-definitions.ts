// Flow definitions from metadata files: a flow's parsed, read-only definition (elements, variables, formulas, text templates, start, status), parsed once per file and shared by every run (docs/explanation/design/language.md).

import { ruleName } from './rules.ts';
import type { SourceFile, SourceTree } from './source-tree.ts';
import { childFlag as flag, childText, childrenNamed, type XmlNode } from './xml.ts';

export interface FlowVariable {
  name: string;
  dataType: string;
  isCollection: boolean;
  isInput: boolean;
  isOutput: boolean;
  objectType?: string;
}

export interface FlowFormula {
  name: string;
  dataType: string;
  expression: string;
}

export interface FlowTextTemplate {
  name: string;
  text: string;
  plainText: boolean;
}

/** A node of the flow that is not a variable, formula, text template, constant or the start: an assignment, a decision, a record create, a screen... `node` is its file's XML, which a runner compiles. */
export interface FlowElement {
  /** The XML element name: `assignments`, `decisions`, `recordCreates`... */
  kind: string;
  name: string;
  node: XmlNode;
}

export interface FlowStart {
  object?: string;
  triggerType?: string;
  recordTriggerType?: string;
  /** The entry conditions: the filter logic (`and`, `or`, `1 AND 2`, `no_conditions`...) and the filter nodes. */
  filterLogic?: string;
  filters: readonly XmlNode[];
  /** Where several flows run on one save, lowest first; unset when the flow does not say. */
  triggerOrder?: number;
  /** The first element's name. */
  connector?: string;
  node: XmlNode;
}

export interface FlowDefinition {
  /** The API name: the file's name, under its package's namespace as `ns__Name`. */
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

/** XML elements of a flow that are not elements of its graph. */
const NOT_ELEMENTS = new Set(['variables', 'formulas', 'textTemplates', 'constants', 'start', 'processMetadataValues', 'environments', 'description', 'interviewLabel', 'label', 'processType', 'status', 'apiVersion', 'runInMode', 'triggerOrderHint', 'fullName', 'startElementReference', 'sourceTemplate', 'migratedFromWorkflowRuleName', 'isTemplate', 'isOverridable', 'overriddenFlow', 'urls', 'sourceBuilder']);

function deepFreeze<T extends object>(o: T): T {
  Object.freeze(o);
  for (const v of Object.values(o)) if (v && typeof v === 'object' && !Object.isFrozen(v)) deepFreeze(v);
  return o;
}

/** The definition of one flow's XML; read-only. `name` is the API name. */
export function parseFlowDefinition(xml: XmlNode, name: string): FlowDefinition {
  const start = xml.children.find((c) => c.name === 'start');
  // The trigger order is a child of the Flow (the org rejects it inside `start`).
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
    variables: named('variables', (n, nm) => ({ name: nm, dataType: childText(n, 'dataType') ?? '', isCollection: flag(n, 'isCollection'), isInput: flag(n, 'isInput'), isOutput: flag(n, 'isOutput'), ...(childText(n, 'objectType') !== undefined && { objectType: childText(n, 'objectType')! }) })),
    formulas: named('formulas', (n, nm) => ({ name: nm, dataType: childText(n, 'dataType') ?? '', expression: childText(n, 'expression') ?? '' })),
    textTemplates: named('textTemplates', (n, nm) => ({ name: nm, text: childText(n, 'text') ?? '', plainText: flag(n, 'isViewedAsPlainText') })),
    node: xml,
  };
  return deepFreeze(def);
}

/** Parsed files by path: the definition is the same object for every caller while the file is unchanged. */
const parsed = new Map<string, { stamp: string; flow: FlowDefinition }>();

/** The flows of the tree, by lowercase API name, whatever their status: `Flow.Interview.<Name>` of a Draft or Obsolete flow compiles and starts in the org (case core/044), while record-triggered runs need status Active. A file later in the tree's order replaces one of the same name. */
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
