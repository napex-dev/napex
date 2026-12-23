// Flow runner: compiling a flow definition once into closures, kept by the definition for every run (docs/explanation/design/language.md).

import { childText, type FlowDefinition, type XmlNode } from '@napex/mirror';
import type { FlowRunner } from '../flow-runner.ts';
import type { CompiledFlow, Element } from './compiled.ts';
import { compileEntry } from './entry.ts';

/** What an element module compiles against: the flow's variable slots and a way to name the element that follows. */
export interface Build {
  def: FlowDefinition;
  /** The slot of a name that already has one (a variable of the flow, or a name an element compiled earlier made); undefined for any other. Does not make one. */
  existingSlot(name: string): number | undefined;
  /** The slot of a name an element makes (the automatic output of Get Records, a loop's item, its position): given on first use, so elements compile in any order. */
  slotOf(name: string): number;
  /** The slot of one output (lower-cased name) of an element that stores its outputs automatically, given when a reference to `Element.output` compiles. */
  outputSlot(element: string, output: string): number;
  /** The outputs of an element that a reference reads, by name, with their slots. Complete once the flow has compiled, so read it when a run performs. */
  outputSlots(element: string): ReadonlyMap<string, number>;
  /**
   * The follower of an element, from its `connector` (or `defaultConnector`) child: a function returning the element to go on
   * with, or null where the flow ends there. The target is looked up when the flow finishes compiling, so a connector may
   * point forward or back.
   */
  link(node: XmlNode, connector?: string): () => Element | null;
  /** The element a name stands for, resolved after compiling; null for a name the flow lacks. */
  element(name: string | undefined): () => Element | null;
  /** The active flow of this name in the project, or undefined; the compiled form records it, so it is compiled again where the name later resolves to another flow. */
  resolveFlow(name: string): FlowDefinition | undefined;
}

/** Compiled forms by definition: shared by every run of the session, never holding run state (rule 1 and 2). */
const compiled = new WeakMap<FlowDefinition, CompiledFlow>();

/** The compiled form of a flow, built on its first use. A construct the runner has not built compiles to a gap that is raised only when reached. */
export function compiledFlow(fl: FlowRunner, def: FlowDefinition): CompiledFlow {
  let flow = compiled.get(def);
  if (flow && [...flow.bindings].every(([name, to]) => fl.flows.get(name) === to)) return flow;
  const bindings = new Map<string, FlowDefinition | undefined>();
  const slots = new Map([...def.variables.keys()].map((name, i) => [name.toLowerCase(), i]));
  const built = new Map<string, Element>();
  const readOutputs = new Map<string, Map<string, number>>();
  const element = (name: string | undefined) => () => (name ? built.get(name) ?? null : null);
  const b: Build = {
    def,
    existingSlot: (name) => slots.get(name.toLowerCase()),
    slotOf(name) {
      const key = name.toLowerCase();
      let slot = slots.get(key);
      if (slot === undefined) slots.set(key, (slot = slots.size));
      return slot;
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
      const to = fl.flows.get(name.toLowerCase());
      bindings.set(name.toLowerCase(), to);
      return to;
    },
    link(node, connector = 'connector') {
      const c = node.children.find((n) => n.name === connector);
      return element(c && childText(c, 'targetReference'));
    },
  };
  // Only the start's own connector is a path that runs. A scheduled path of an after-save flow (Run Asynchronously or timed) never
  // runs in a test or in anonymous Apex: the org shows no record of it at Test.stopTest (cases tests/Tst_FlowAsync, dml/220), and
  // flows triggered on a schedule are not record flows at all. So `scheduledPaths` is deliberately not read.
  for (const el of def.elements.values()) built.set(el.name, fl.compileElement(b, el));
  flow = { def, slots: slots.size, start: built.get(def.start.connector ?? '') ?? null, entry: compileEntry(def), bindings };
  compiled.set(def, flow);
  return flow;
}
