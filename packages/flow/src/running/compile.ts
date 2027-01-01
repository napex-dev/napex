// Flow runner: compiling a flow definition once into closures, kept by the definition for every run (docs/explanation/design/language.md).

import { childText, childrenNamed, type FlowDefinition, type FlowElement } from '@napex/schema';
import { feature, platformName, NotImplementedError } from '@napex/apex-model';
import * as elements from '../elements/index.ts';
import type { Build, CompiledFlow, Element, UnbuiltStep } from './compiled.ts';
import type { FlowHost } from './host.ts';
import { compileEntry } from './entry.ts';
import { flowGap, gapElement } from './gap.ts';

export type Flows = ReadonlyMap<string, FlowDefinition>;

const compilers: Readonly<Record<string, ((b: Build, el: FlowElement) => Element) | undefined>> = elements;

const compileElement = (b: Build, el: FlowElement): Element => compilers[el.kind]?.(b, el) ?? gapElement(b, el.name, feature`element ${platformName(el.kind)}`);

const compiled = new WeakMap<FlowDefinition, CompiledFlow>();

export function activeFlow(flows: Flows, host: FlowHost, name: string): FlowDefinition {
  const def = flows.get(name.toLowerCase());
  if (!def) throw new NotImplementedError(`flow ${name}: the project's source has no active flow of this name`, host.loc, 'project-data');
  return def;
}

export function compiledFlow(flows: Flows, def: FlowDefinition): CompiledFlow {
  let flow = compiled.get(def);
  if (flow && [...flow.bindings].every(([name, to]) => flows.get(name) === to)) return flow;
  const bindings = new Map<string, FlowDefinition | undefined>();
  const slots = new Map([...def.variables.keys()].map((name, i) => [name.toLowerCase(), i]));
  const outcomes = new Map<string, number>();
  if (def.processType === 'Workflow') {
    for (const rule of childrenNamed(def.node, 'decisions').flatMap((d) => childrenNamed(d, 'rules'))) {
      const key = (childText(rule, 'name') ?? '').toLowerCase();
      if (!slots.has(key)) slots.set(key, slots.size);
      outcomes.set(key, slots.get(key)!);
    }
  }
  const built = new Map<string, Element>();
  const readOutputs = new Map<string, Map<string, number>>();
  const element = (name: string | undefined) => () => (name ? built.get(name) ?? null : null);
  const unbuilt: UnbuiltStep[] = [];
  const b: Build = {
    def,
    gap(step, reason) {
      unbuilt.push({ step, reason: reason.text, general: reason.general });
      return (fr) => {
        throw flowGap(fr, step, reason.text);
      };
    },
    outcomeSlot: (rule) => outcomes.get(rule.toLowerCase()),
    existingSlot: (name) => slots.get(name.toLowerCase()),
    slotOf(name) {
      const key = name.toLowerCase();
      let slot = slots.get(key);
      if (slot === undefined) slots.set(key, (slot = slots.size));
      return slot;
    },
    slotNamed(name) {
      const key = name.toLowerCase();
      return slots.get(key) ?? ([...def.elements.values()].some((e) => e.name.toLowerCase() === key) ? b.slotOf(key) : undefined);
    },
    outputSlot(owner, output) {
      const key = owner.toLowerCase();
      const outputs = readOutputs.get(key) ?? new Map<string, number>();
      readOutputs.set(key, outputs);
      let slot = outputs.get(output);
      if (slot === undefined) outputs.set(output, (slot = b.slotOf(`${key}.${output}`)));
      return slot;
    },
    outputSlots: (owner) => readOutputs.get(owner.toLowerCase()) ?? new Map(),
    element,
    resolveFlow(name) {
      const to = flows.get(name.toLowerCase());
      bindings.set(name.toLowerCase(), to);
      return to && { def: to, compiled: () => compiledFlow(flows, to) };
    },
    link(node, connector = 'connector') {
      const c = node.children.find((n) => n.name === connector);
      return element(c && childText(c, 'targetReference'));
    },
  };
  for (const el of def.elements.values()) built.set(el.name, compileElement(b, el));
  const entry = compileEntry(b);
  flow = { def, slots: slots.size, start: built.get(def.start.connector ?? childText(def.node, 'startElementReference') ?? '') ?? null, outcomes: [...outcomes.values()], entry, bindings, unbuilt };
  compiled.set(def, flow);
  return flow;
}
