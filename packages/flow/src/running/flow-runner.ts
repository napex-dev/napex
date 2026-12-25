// Flow runner: the runner of a project's flows, as the order of execution, `Flow.Interview` and `Invocable.Action` call it.

import type { FlowDefinition } from '@napex/schema';
import type { FlowInvocation, FlowRunnerPort, InterviewState, NativeContext, NativeClasses, RecordFlowFailure, RecordFlowRun, Value } from '@napex/apex-model';
import type { FlowHost } from './host.ts';
import { interviewTypes, invokeFlow, newInterview, startInterview } from './interview.ts';
import { runRecordFlows } from './record-run.ts';

export class FlowRunner implements FlowRunnerPort {
  private readonly flows: ReadonlyMap<string, FlowDefinition>;
  private readonly hostOf: (ctx: NativeContext) => FlowHost;
  readonly names: ReadonlySet<string>;

  constructor(flows: ReadonlyMap<string, FlowDefinition>, hostOf: (ctx: NativeContext) => FlowHost) {
    this.flows = flows;
    this.hostOf = hostOf;
    this.names = new Set(flows.keys());
  }

  runRecordFlows(ctx: NativeContext, run: RecordFlowRun): RecordFlowFailure[] {
    return runRecordFlows(this.flows, this.hostOf(ctx), run);
  }

  newInterview(ctx: NativeContext, name: string, inputs: Value): InterviewState | undefined {
    return newInterview(this.flows, this.hostOf(ctx), name, inputs);
  }

  startInterview(ctx: NativeContext, interview: InterviewState): void {
    startInterview(this.flows, this.hostOf(ctx), interview);
  }

  invokeFlow(ctx: NativeContext, name: string, inputs: Value): FlowInvocation | undefined {
    return invokeFlow(this.flows, this.hostOf(ctx), name, inputs);
  }

  interviewTypes(): NativeClasses {
    return interviewTypes(this.flows, (ctx, name, inputs) => this.newInterview(ctx, name, inputs));
  }
}
