// Flow runner: the shapes of a compiled flow (elements as closures, steps, the frame that holds a run's state) that every element module builds and the scheduler runs.

import type { FlowDefinition, XmlNode } from '@napex/schema';
import type { ApexObject, Feature, RecordFlowError, RecordFlowRow, SObjectDescribe, Value } from '@napex/apex-model';
import type { FlowHost } from './host.ts';

export interface Frame {
  host: FlowHost;
  flow: CompiledFlow;
  slots: Value[];
  record: ApexObject | undefined;
  prior: ApexObject | undefined;
  savedBeside?: readonly RecordFlowRow[];
  recordWritable: boolean;
  recordIsCopy: boolean;
  recordWritten?: Set<string>;
  onEvent?: true;
  faultMessage?: string;
  customErrors?: Map<string, RecordFlowError>;
}

export type Origin = { from: 'field' } | { from: 'literal' } | { from: 'constant' } | { from: 'variable' | 'formula'; dataType: string; scale: number | undefined };

export type Read = (fr: Frame) => Value;
export type Write = (fr: Frame, v: Value, origin?: Origin) => void;

export type Step = Element | null | Wait<any>;

export interface Element {
  name: string;
  run(fr: Frame): Step;
}

export interface Fault {
  code: string;
  message: string;
  unhandled: string;
  hidesCode?: true;
}

export interface Batch<R> {
  perform(entries: Entry<R>[]): void;
}

export interface Entry<R> {
  frame: Frame;
  request: R;
  fault?: Fault;
}

export interface Wait<R> {
  batch: Batch<R>;
  request: R;
  then: Element | null;
  onFault?: Element | null;
}

export interface EntryConditions {
  admits(host: FlowHost, object: SObjectDescribe, row: RecordFlowRow): boolean;
}

export interface UnbuiltStep {
  step: string;
  reason: string;
  general: string;
}

export interface CompiledFlow {
  def: FlowDefinition;
  slots: number;
  start: Element | null;
  outcomes: readonly number[];
  entry: EntryConditions | null;
  bindings: ReadonlyMap<string, FlowDefinition | undefined>;
  unbuilt: readonly UnbuiltStep[];
}

export interface Build {
  def: FlowDefinition;
  gap(step: string, reason: Feature): (fr: Frame) => never;
  existingSlot(name: string): number | undefined;
  outcomeSlot(rule: string): number | undefined;
  slotOf(name: string): number;
  slotNamed(name: string): number | undefined;
  outputSlot(element: string, output: string): number;
  outputSlots(element: string): ReadonlyMap<string, number>;
  link(node: XmlNode, connector?: string): () => Element | null;
  element(name: string | undefined): () => Element | null;
  resolveFlow(name: string): { def: FlowDefinition; compiled(): CompiledFlow } | undefined;
}

export const isWait = (s: Step): s is Wait<any> => s !== null && 'batch' in s;
