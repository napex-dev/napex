// Flow runner: interviews started from Apex (`Flow.Interview`): reading the input map, running an autolaunched flow to its end (as `start()` and as an `Invocable.Action` do), and the Apex classes `Flow.Interview.<Name>` of the project's flows.

import type { FlowDefinition, FlowVariable } from '@napex/schema';
import { ApexException, NotImplementedError, defineNativeClasses, isId, string, type FlowInvocation, type InterviewState, type NativeContext, type NativeClasses, type Value } from '@napex/apex-model';
import { itemsOf } from '../resources/collections.ts';
import { compiledFlow, type Flows } from './compile.ts';
import { unhandledFault } from './fault.ts';
import { declaredOutputs, interviewFrame, outputsOf } from './frame.ts';
import type { Frame } from './compiled.ts';
import type { FlowHost } from './host.ts';
import { isNumber } from './variable-start.ts';
import { advance } from './scheduler.ts';

function inputsOf(host: FlowHost, map: Value): Map<string, Value> {
  const out = new Map<string, Value>();
  if (map === null) return out;
  for (const [key, value] of host.entriesOf(map)) if (key !== null) out.set(host.textOf(key).toLowerCase(), value);
  return out;
}

export function newInterview(flows: Flows, host: FlowHost, name: string, inputs: Value): InterviewState | undefined {
  const def = flows.get(name.toLowerCase());
  return def && { flow: def.name, inputs: inputsOf(host, inputs) };
}

export function isLocalNamespace(host: FlowHost, namespaces: ReadonlySet<string>, namespace: string): boolean {
  if (/^[ \t\n]*$/.test(namespace)) return true;
  if (namespaces.has(namespace.toLowerCase()) || !namespace.trim()) throw new NotImplementedError(`Flow.Interview.createInterview in the namespace ${namespace}`, host.loc);
  return false;
}

function refuseStart(def: FlowDefinition, host: FlowHost): void {
  if (def.processType === undefined || def.processType === 'AutoLaunchedFlow') return;
  if (def.processType === 'Flow') throw new ApexException('System.FlowException', "Start can't be called on a flow with the process type Screen Flow.");
  throw new NotImplementedError(`flow ${def.name}: Flow.Interview of the process type ${def.processType}`, host.loc);
}

const SPACE_AROUND = /^[ \t\n]+|[ \t\n]+$/g;

function trimmedInputs(def: FlowDefinition, host: FlowHost, inputs: ReadonlyMap<string, Value>): Map<string, Value> {
  const texts = new Map([...def.variables.values()].filter((v) => v.isInput && v.dataType === 'String').map((v) => [v.name.toLowerCase(), v]));
  return new Map([...inputs].map(([name, value]) => {
    const unrecorded = (what: string) => new NotImplementedError(`flow ${def.name}: Flow.Interview with ${what} in the input ${texts.get(name)!.name}`, host.loc);
    if (!texts.has(name)) return [name, value];
    if (itemsOf(value).some(isPadded)) throw unrecorded('a text collection that holds spaces around a text');
    if (value?.t !== 'String' || !isPadded(value)) return [name, value];
    const text = value.v.replace(SPACE_AROUND, '');
    if (text !== text.trim()) throw unrecorded('white space other than spaces, tabs and line feeds around a text');
    return [name, string(text)];
  }));
}

const isPadded = (v: Value): boolean => v?.t === 'String' && v.v !== v.v.trim();

const UNRECORDED_FROM = 1e7;

function writtenNumber(v: Value): string | undefined {
  if (v?.t !== 'Integer' && v?.t !== 'Decimal') return undefined;
  const text = String(v.v);
  return Math.abs(Number(text)) < UNRECORDED_FROM && !/e/i.test(text) ? text : undefined;
}

function givenNumbers(frame: Frame, inputs: ReadonlyMap<string, Value>): Frame['givenNumbers'] {
  return new Map([...frame.flow.def.variables.values()].flatMap((v, i) => {
    const written = v.isInput && isNumber(v) ? writtenNumber(inputs.get(v.name.toLowerCase()) ?? null) : undefined;
    return written === undefined ? [] : [[i, { held: frame.slots[i]!, written }] as const];
  }));
}

export function startInterview(flows: Flows, host: FlowHost, interview: InterviewState): void {
  const def = flows.get(interview.flow.toLowerCase())!;
  refuseStart(def, host);
  const inputs = trimmedInputs(def, host, interview.inputs);
  const frame = interviewFrame(host, compiledFlow(flows, def), inputs);
  frame.givenNumbers = givenNumbers(frame, inputs);
  try {
    const [failure] = advance([frame], frame.flow);
    if (failure) throw host.runningTest() ? new ApexException('System.FlowException', failure.fault.unhandled) : unhandledFault();
  } finally {
    interview.outputs = outputsOf(frame);
  }
}

export function invokeFlow(flows: Flows, host: FlowHost, name: string, inputs: Value): FlowInvocation | undefined {
  const interview = newInterview(flows, host, name, inputs);
  if (!interview) return undefined;
  const def = flows.get(name.toLowerCase())!;
  if (def.processType !== undefined && def.processType !== 'AutoLaunchedFlow') throw new NotImplementedError(`flow ${def.name}: Invocable.Action of the process type ${def.processType}`, host.loc);
  const refused = refusedInput(def, interview.inputs);
  if (refused) return { fault: refused };
  for (const v of def.variables.values()) {
    const value = v.isInput && v.dataType === 'String' ? (interview.inputs.get(v.name.toLowerCase()) ?? null) : null;
    if ([value, ...itemsOf(value)].some(isPadded)) throw new NotImplementedError(`flow ${def.name}: Invocable.Action with spaces around a text in the input ${v.name}`, host.loc);
  }
  const frame = interviewFrame(host, compiledFlow(flows, def), interview.inputs);
  const [failure] = advance([frame], frame.flow);
  if (!failure) return { outputs: declaredOutputs(frame) };
  if (failure.fault.code === 'APEX_FAILED') throw new NotImplementedError(`flow ${def.name}: Invocable.Action of a flow whose Apex action fails`, host.loc);
  if (failure.fault.hidesCode) throw new NotImplementedError(`flow ${def.name}: Invocable.Action of a flow whose logged email is refused (${failure.fault.code})`, host.loc);
  return { fault: { code: failure.fault.code, message: failure.fault.unhandled } };
}

function refusedInput(def: FlowDefinition, inputs: ReadonlyMap<string, Value>): { code: string; message: string } | undefined {
  for (const v of def.variables.values()) {
    if (!v.isInput || v.dataType !== 'String') continue;
    const value = inputs.get(v.name.toLowerCase());
    const given = !v.isCollection ? isId(value ?? null) && 'ID' : value?.t === 'Ref' && value.v.type.args[0]?.name === 'Id' && 'ScalarList';
    if (given) return { code: 'INVALID_INPUT', message: `The input parameter "${v.name}" can't accept values of type ${given}.` };
  }
  return undefined;
}

function apexTypeOf(v: FlowVariable): string {
  const base = { String: 'String', Number: 'Decimal', Currency: 'Decimal', Boolean: 'Boolean', Date: 'Date', DateTime: 'Datetime', SObject: v.objectType }[v.dataType] ?? 'Object';
  return v.isCollection ? `List<${base}>` : base;
}

const stateOf = (self: { native?: unknown }): InterviewState => self.native as InterviewState;

export function interviewTypes(flows: Flows, start: (ctx: NativeContext, name: string, inputs: Value) => InterviewState | undefined): NativeClasses {
  const classOf = (def: FlowDefinition) => ({
    superclass: 'Flow.Interview',
    constructors: [
      {
        params: ['Map<String,Object>'],
        impl: (ctx: NativeContext, self: { native?: unknown }, [inputs]: Value[]) => {
          self.native = start(ctx, def.name, inputs ?? null);
          if ((inputs ?? null) === null) throw new ApexException('System.NullPointerException', 'Argument initialValues cannot be null');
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
  return defineNativeClasses({
    name: 'flow/interview-types',
    register(r) {
      for (const def of flows.values()) r.defineClass(`Flow.Interview.${def.name}`, classOf(def));
    },
  });
}
