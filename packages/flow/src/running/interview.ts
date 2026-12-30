// Flow runner: interviews started from Apex (`Flow.Interview`): reading the input map, running an autolaunched flow to its end (as `start()` and as an `Invocable.Action` do), and the Apex classes `Flow.Interview.<Name>` of the project's flows.

import type { FlowDefinition, FlowVariable } from '@napex/schema';
import { ApexException, NotImplementedError, defineNativeClasses, isId, string, type ApexType, type FlowInvocation, type InterviewState, type NativeContext, type NativeClasses, type Value } from '@napex/apex-model';
import { noteGivenItems } from '../resources/collections.ts';
import { givenByApex } from '../resources/number-text.ts';
import { isNumber } from '../resources/variable-types.ts';
import { compiledFlow, type Flows } from './compile.ts';
import { REFUSED_QUERY, unhandledFault } from './fault.ts';
import { declaredOutputs, interviewFrame, outputsOf } from './frame.ts';
import type { FlowHost } from './host.ts';
import { advance } from './scheduler.ts';

function inputsOf(host: FlowHost, map: Value): Map<string, Value> {
  const out = new Map<string, Value>();
  if (map === null) return out;
  for (const [key, value] of host.entriesOf(map)) if (key !== null) out.set(host.textOf(key).toLowerCase(), value);
  noteGivenItems(out.values());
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

const TRIMMED = new Set(['String', 'Picklist', 'Multipicklist']);
const EDGES = /^[\0- ]+|[\0- ]+$/g;

function takenByInterview(v: FlowVariable, value: Value): Value {
  if (isNumber(v)) return givenByApex(value);
  if (!TRIMMED.has(v.dataType) || value?.t !== 'String' || value.id) return value;
  const text = value.v.replace(EDGES, '');
  return text === '' && v.dataType !== 'String' ? null : string(text);
}

function interviewInputs(def: FlowDefinition, inputs: ReadonlyMap<string, Value>): Map<string, Value> {
  return new Map([...def.variables.values()].flatMap((v) => {
    const name = v.name.toLowerCase();
    return v.isInput && inputs.has(name) ? [[name, takenByInterview(v, inputs.get(name)!)] as const] : [];
  }));
}

export function startInterview(flows: Flows, host: FlowHost, interview: InterviewState): void {
  const def = flows.get(interview.flow.toLowerCase())!;
  refuseStart(def, host);
  const frame = interviewFrame(host, compiledFlow(flows, def), interviewInputs(def, interview.inputs));
  try {
    const [failure] = advance([frame], frame.flow);
    if (failure) throw host.runningTest() ? Object.assign(new ApexException('System.FlowException', failure.fault.unhandled), { systemCode: true }) : unhandledFault();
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
  if (refused) return { fault: { ...refused, beforeStart: true } };
  const frame = interviewFrame(host, compiledFlow(flows, def), interview.inputs);
  const [failure] = advance([frame], frame.flow);
  if (!failure) return { outputs: declaredOutputs(frame) };
  if (failure.fault.code === 'APEX_FAILED') throw new NotImplementedError(`flow ${def.name}: Invocable.Action of a flow whose Apex action fails`, host.loc);
  if (failure.fault.code === REFUSED_QUERY) throw new NotImplementedError(`flow ${def.name}: Invocable.Action of a flow whose record filter fails`, host.loc);
  if (failure.fault.hidesCode) throw new NotImplementedError(`flow ${def.name}: Invocable.Action of a flow whose logged email is refused (${failure.fault.code})`, host.loc);
  return { fault: { code: failure.fault.code, message: failure.fault.unhandled } };
}

const isScalarList = ({ name, args }: ApexType): boolean => args[0]?.name === 'Id' || (name === 'List' && args[0]?.name === 'String');

function refusedInput(def: FlowDefinition, inputs: ReadonlyMap<string, Value>): { code: string; message: string } | undefined {
  for (const v of def.variables.values()) {
    if (!v.isInput || v.dataType !== 'String') continue;
    const value = inputs.get(v.name.toLowerCase());
    const given = !v.isCollection ? isId(value ?? null) && 'ID' : value?.t === 'Ref' && isScalarList(value.v.type) && 'ScalarList';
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
