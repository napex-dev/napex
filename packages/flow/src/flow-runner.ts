// Flow runner: the core class, its state, the entry point of the order of execution, and the dispatch from a flow element's kind to the module that compiles it. Everything else is a function in ./flow-runner/.

import type { FlowDefinition, FlowElement } from '@napex/mirror';
import type { FlowInvocation, FlowRunnerPort, FlowServices, InterviewState, NativeContext, Plugin, RecordFlowFailure, RecordFlowRun, Value } from '@napex/plugin-api';
import { compileApexAction } from './flow-runner/apex-action.ts';
import { compileAssignment } from './flow-runner/assignment.ts';
import type { Build } from './flow-runner/compile.ts';
import type { Element } from './flow-runner/compiled.ts';
import { compileCustomError } from './flow-runner/custom-error.ts';
import { gapElement } from './flow-runner/gap.ts';
import { interviewTypes, invokeFlow, newInterview, startInterview } from './flow-runner/interview.ts';
import { runRecordFlows } from './flow-runner/record-run.ts';
import { compileDecision } from './flow-runner/decision.ts';
import { compileLoop } from './flow-runner/loop.ts';
import { compileRecordCreate } from './flow-runner/record-create.ts';
import { compileRecordDelete } from './flow-runner/record-delete.ts';
import { compileRecordLookup } from './flow-runner/record-lookup.ts';
import { compileRecordUpdate } from './flow-runner/record-update.ts';
import { compileSubflow } from './flow-runner/subflow.ts';

/**
 * The Flow runner: the project's active flows by lowercase API name, and the entry points that run them. A flow's compiled form
 * hangs off its definition (flow-runner/compile.ts), not off a runner, so a session's runners share it.
 *
 * A new element is a module in ./flow-runner/ with a function `compileX(b, el): Element` and one `case` in `compileElement`.
 */
export class FlowRunner implements FlowRunnerPort {
  readonly flows: ReadonlyMap<string, FlowDefinition>;

  constructor(flows: ReadonlyMap<string, FlowDefinition>) {
    this.flows = flows;
  }

  /** Runs the record-triggered flows of a phase: one flow at a time, an interview per row, the interviews of a flow in step. Returns the rows a flow failed. */
  runRecordFlows(ctx: NativeContext, run: RecordFlowRun): RecordFlowFailure[] {
    return runRecordFlows(this, ctx, run);
  }

  newInterview(ctx: NativeContext, name: string, inputs: Value): InterviewState | undefined {
    return newInterview(this, ctx, name, inputs);
  }

  startInterview(ctx: NativeContext, interview: InterviewState, services: FlowServices): void {
    startInterview(this, ctx, interview, services);
  }

  invokeFlow(ctx: NativeContext, name: string, inputs: Value, services: FlowServices): FlowInvocation | undefined {
    return invokeFlow(this, ctx, name, inputs, services);
  }

  /** The native classes `Flow.Interview.<Name>` of the runner's flows. */
  interviewTypes(): Plugin {
    return interviewTypes(this);
  }

  /** The element dispatch: the kind of a flow's XML element to the module that compiles it. A kind not built compiles to a gap raised when an interview reaches it. */
  compileElement(b: Build, el: FlowElement): Element {
    switch (el.kind) {
      case 'actionCalls':
        return compileApexAction(b, el);
      case 'assignments':
        return compileAssignment(b, el);
      case 'customErrors':
        return compileCustomError(b, el);
      case 'decisions':
        return compileDecision(b, el);
      case 'loops':
        return compileLoop(b, el);
      case 'recordCreates':
        return compileRecordCreate(b, el);
      case 'recordDeletes':
        return compileRecordDelete(b, el);
      case 'recordLookups':
        return compileRecordLookup(b, el);
      case 'recordUpdates':
        return compileRecordUpdate(b, el);
      case 'subflows':
        return compileSubflow(b, el);
      default:
        return gapElement(el.name, `element ${el.kind}`);
    }
  }
}
