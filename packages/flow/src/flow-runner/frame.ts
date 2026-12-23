// Flow runner: making the frame of an interview: the state of one run of a compiled flow, for a record-triggered flow, an Apex start and a subflow alike.

import type { ApexObject, FlowServices, NativeContext } from '@napex/plugin-api';
import type { FlowRunner } from '../flow-runner.ts';
import type { CompiledFlow, Frame } from './compiled.ts';

/** What differs between the starts of an interview: the record a record-triggered flow runs for and what the flow may do through the save. */
export interface FrameStart {
  services: FlowServices | undefined;
  record?: ApexObject;
  prior?: ApexObject;
  /** Whether `$Record` may be written: a before-save flow, not a flow that runs for a delete. */
  recordWritable?: boolean;
  /** Whether `$Record` is the flow's own copy of the stored record: an after-save flow's writes to it are its own until it saves them. */
  recordIsCopy?: boolean;
}

/** A frame for an interview of the compiled flow, with every variable null. */
export function newFrame(fl: FlowRunner, ctx: NativeContext, flow: CompiledFlow, start: FrameStart): Frame {
  return { ctx, flow, slots: new Array(flow.slots).fill(null), record: start.record, prior: start.prior, recordWritable: start.recordWritable ?? false, recordIsCopy: start.recordIsCopy ?? false, services: start.services, runner: fl };
}
