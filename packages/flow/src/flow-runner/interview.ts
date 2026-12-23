// Flow runner: interviews started from Apex (`Flow.Interview`): reading the input map, running an autolaunched flow to its end (as `start()` and as an `Invocable.Action` do), and the Apex classes `Flow.Interview.<Name>` of the project's flows.

import type { FlowDefinition, FlowVariable } from '@napex/mirror';
import { ApexException, NotImplementedError, definePlugin, type FlowInvocation, type FlowServices, type InterviewState, type NativeContext, type Plugin, type Value } from '@napex/plugin-api';
import type { FlowRunner } from '../flow-runner.ts';
import { compiledFlow } from './compile.ts';
import type { Frame } from './compiled.ts';
import { unhandledFault } from './fault.ts';
import { newFrame } from './frame.ts';
import { advance } from './scheduler.ts';

/** The entries of an Apex `Map<String, Object>` by lowercase key; null is no entries. */
function inputsOf(ctx: NativeContext, map: Value): Map<string, Value> {
  const out = new Map<string, Value>();
  if (map === null) return out;
  const keys = ctx.call(map, 'keySet', []);
  const it = ctx.call(keys, 'iterator', []);
  while ((ctx.call(it, 'hasNext', []) as { v: boolean }).v) {
    const key = ctx.call(it, 'next', []);
    if (key !== null) out.set(ctx.toString(key).toLowerCase(), ctx.call(map, 'get', [key]));
  }
  return out;
}

/** A new interview of the flow of this name, or undefined where the project has no flow of it. A Draft or Obsolete flow counts: it starts in the org (case core/044). */
export function newInterview(fl: FlowRunner, ctx: NativeContext, name: string, inputs: Value): InterviewState | undefined {
  const def = fl.flows.get(name.toLowerCase());
  return def && { flow: def.name, inputs: inputsOf(ctx, inputs) };
}

/** A frame for an interview of the flow with the inputs given by lowercase name (an Apex start and a subflow element both make one). */
export function interviewFrame(fl: FlowRunner, ctx: NativeContext, def: FlowDefinition, inputs: ReadonlyMap<string, Value>, services: FlowServices | undefined): Frame {
  const frame = newFrame(fl, ctx, compiledFlow(fl, def), { services });
  [...def.variables.values()].forEach((v, i) => {
    // A name the flow does not declare as input is ignored, as the org does (case core/035).
    if (v.isInput) frame.slots[i] = inputs.get(v.name.toLowerCase()) ?? null;
  });
  return frame;
}

/** The values of the variables a finished interview's flow declares as output, by lowercase name. */
export function outputsOf(frame: Frame): Map<string, Value> {
  return new Map([...declaredOutputs(frame)].map(([name, value]) => [name.toLowerCase(), value]));
}

/** The same outputs by the name the flow declares each, as an invocable action gives them. */
function declaredOutputs(frame: Frame): Map<string, Value> {
  const variables = [...frame.flow.def.variables.values()];
  return new Map(variables.flatMap((v, i): [string, Value][] => (v.isOutput ? [[v.name, frame.slots[i]!]] : [])));
}

/**
 * What `start()` does with a flow of its process type. An autolaunched flow runs, a record-triggered one too, with no `$Record` and its
 * entry conditions not read (case dml/231). A screen flow refuses with the org's FlowException (case dml/231). Any other type is unrecorded: a gap.
 */
function refuseStart(def: FlowDefinition, ctx: NativeContext): void {
  if (def.processType === undefined || def.processType === 'AutoLaunchedFlow') return;
  if (def.processType === 'Flow') throw new ApexException('System.FlowException', "Start can't be called on a flow with the process type Screen Flow.");
  throw new NotImplementedError(`flow ${def.name}: Flow.Interview of the process type ${def.processType}`, ctx.loc);
}

/** Runs the interview's flow to its end. The outputs are the values of the variables the flow declares as output. */
export function startInterview(fl: FlowRunner, ctx: NativeContext, interview: InterviewState, services: FlowServices): void {
  const def = fl.flows.get(interview.flow.toLowerCase())!;
  refuseStart(def, ctx);
  const frame = interviewFrame(fl, ctx, def, interview.inputs, services);
  try {
    // A fault no fault connector handles fails the start with the org's one generic text, whatever the cause (cases core/040, dml/183).
    if (advance([frame], frame.flow).length) throw unhandledFault();
  } finally {
    // An interview that failed has started all the same: its outputs read back as they stood (case core/040).
    interview.outputs = outputsOf(frame);
  }
}

/** Runs a new interview of the flow as an invocable action does (case core/049): an autolaunched flow only, and an unhandled fault comes back with its status code and text. */
export function invokeFlow(fl: FlowRunner, ctx: NativeContext, name: string, inputs: Value, services: FlowServices): FlowInvocation | undefined {
  const interview = newInterview(fl, ctx, name, inputs);
  if (!interview) return undefined;
  const def = fl.flows.get(name.toLowerCase())!;
  if (def.processType !== undefined && def.processType !== 'AutoLaunchedFlow') throw new NotImplementedError(`flow ${def.name}: Invocable.Action of the process type ${def.processType}`, ctx.loc);
  const frame = interviewFrame(fl, ctx, def, interview.inputs, services);
  const [failure] = advance([frame], frame.flow);
  if (!failure) return { outputs: declaredOutputs(frame) };
  // An Apex action's fault carries a made-up error number: unrecorded (docs/explanation/design/principles.md).
  if (failure.fault.code === 'APEX_FAILED') throw new NotImplementedError(`flow ${def.name}: Invocable.Action of a flow whose Apex action fails`, ctx.loc);
  return { fault: { code: failure.fault.code, message: failure.fault.unhandled } };
}

/** The Apex type a flow variable has as a typed output property of the interview. */
function apexTypeOf(v: FlowVariable): string {
  const base = { String: 'String', Number: 'Decimal', Currency: 'Decimal', Boolean: 'Boolean', Date: 'Date', DateTime: 'Datetime', SObject: v.objectType }[v.dataType] ?? 'Object';
  return v.isCollection ? `List<${base}>` : base;
}

const stateOf = (self: { native?: unknown }): InterviewState => self.native as InterviewState;

/** One class `Flow.Interview.<Name>` per flow, so `new Flow.Interview.<Name>(inputs)` and its typed output properties resolve; a name the project has no flow of does not (a compile problem, as in the org). */
export function interviewTypes(fl: FlowRunner): Plugin {
  const classOf = (def: FlowDefinition) => ({
    superclass: 'Flow.Interview',
    constructors: [
      {
        params: ['Map<String,Object>'],
        impl: (ctx: NativeContext, self: { native?: unknown }, [inputs]: Value[]) => {
          self.native = newInterview(fl, ctx, def.name, inputs ?? null);
        },
      },
    ],
    memberLookup(_ctx: NativeContext, self: { native?: unknown }, name: string) {
      const v = [...def.variables.values()].find((x) => x.isOutput && x.name.toLowerCase() === name.toLowerCase());
      if (!v) return undefined;
      const outputs = stateOf(self).outputs;
      if (!outputs) throw new ApexException('System.FlowException', 'Interview not started');
      return { type: apexTypeOf(v), value: outputs.get(v.name.toLowerCase()) ?? null };
    },
  });
  return definePlugin({
    name: 'flow/interview-types',
    register(r) {
      for (const def of fl.flows.values()) r.defineClass(`Flow.Interview.${def.name}`, classOf(def));
    },
  });
}
