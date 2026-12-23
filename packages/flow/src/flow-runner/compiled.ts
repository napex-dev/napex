// Flow runner: the shapes of a compiled flow (elements as closures, steps, the frame that holds a run's state) that every element module builds and the scheduler runs.

import type { FlowDefinition } from '@napex/mirror';
import type { ApexObject, FlowServices, NativeContext, RecordFlowError, Value } from '@napex/plugin-api';
import type { FlowRunner } from '../flow-runner.ts';
import type { EntryConditions } from './entry.ts';
import type { Fault } from './fault.ts';

/**
 * The state of one flow interview. A compiled form never holds one (docs/explanation/design/language.md rule 2): it arrives as the argument of
 * every closure, so one compiled flow serves every run.
 */
export interface Frame {
  ctx: NativeContext;
  flow: CompiledFlow;
  /** The flow's variables, by the slot number the compiler gave each. */
  slots: Value[];
  /** `$Record`. A before-save flow writes to it. */
  record: ApexObject | undefined;
  /** `$Record__Prior`. */
  prior: ApexObject | undefined;
  /** Whether `$Record` may be written: not in a flow that runs for a delete. */
  recordWritable: boolean;
  /** Whether `$Record` is the flow's own copy of the stored record (an after-save flow): writes to it save nothing until an Update Records of `$Record`. */
  recordIsCopy: boolean;
  /** What the flow does through the save; given to the interviews of an autolaunched flow. */
  services?: FlowServices;
  /** The runner that started the interview: a subflow is looked up and compiled through it. */
  runner: FlowRunner;
  /** `$Flow.FaultMessage`: the message of the fault a fault connector caught last; unset before any. */
  faultMessage?: string;
  /** The messages of the Custom Error elements the interview reached, by the field each is on ('' for the record), in the order each was first given. */
  customErrors?: Map<string, RecordFlowError>;
}

/** What an element does when its turn comes: names the element that follows, ends the interview (null), or waits for others. */
// `any`: a step waits at a batch of whatever request type its element makes.
export type Step = Element | null | Wait<any>;

/** One element of a flow, compiled. `run` does the element's work and says what comes next. */
export interface Element {
  name: string;
  run(fr: Frame): Step;
}

/**
 * Work that interviews reaching the same element together do once for all of them (Get, Create, Update and Delete Records,
 * an Apex action). The element that owns it returns a Wait; the scheduler gathers the interviews waiting on it.
 */
export interface Batch<R> {
  /** Does the element's work for every waiting interview, each with the request it made. An interview whose work failed gets its `fault` set (fault.ts). */
  perform(entries: Entry<R>[]): void;
}

/** One interview waiting at a batch element: its frame, the request it made, and the fault its work ended in (set by the batch). */
export interface Entry<R> {
  frame: Frame;
  request: R;
  fault?: Fault;
}

/** An interview stopped at a batch element: the request it makes and where it goes on afterwards. */
export interface Wait<R> {
  batch: Batch<R>;
  request: R;
  then: Element | null;
  /** Where the interview goes when its work faults (the element's fault connector); undefined where the element has none and the interview fails. */
  onFault?: Element | null;
}

export interface CompiledFlow {
  def: FlowDefinition;
  /** The number of variable slots a frame needs. */
  slots: number;
  /** The first element: null for a flow with nothing to run. */
  start: Element | null;
  /** The entry conditions: null for a flow that starts for every row of its trigger type. */
  entry: EntryConditions | null;
  /** The flows this one's subflow elements resolved their names to, by lowercase name; undefined for a name with no flow (docs/explanation/design/language.md rule 4). */
  bindings: ReadonlyMap<string, FlowDefinition | undefined>;
}

export const isWait = (s: Step): s is Wait<any> => s !== null && 'batch' in s;
