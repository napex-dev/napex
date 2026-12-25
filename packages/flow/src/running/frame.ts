// Flow runner: the state of one run of a compiled flow, for a record-triggered flow, an Apex start and a subflow alike: how it is made, and the outputs it hands back.

import type { FlowVariable } from '@napex/schema';
import { string, type ApexObject, type Value } from '@napex/apex-model';
import type { CompiledFlow, Frame } from './compiled.ts';
import { flowGap } from './gap.ts';
import type { FlowHost } from './host.ts';

export interface FrameStart {
  record?: ApexObject;
  prior?: ApexObject;
  recordWritable?: boolean;
  recordIsCopy?: boolean;
}

function defaultOf(frame: Frame, v: FlowVariable): Value {
  const literal = v.value!.children[0];
  const recorded = v.dataType === 'String' && !v.isCollection && !v.isInput && literal?.name === 'stringValue' && !literal.text.includes('{!');
  if (recorded) return string(literal.text);
  throw flowGap(frame, v.name, `the default value of ${v.isInput ? 'an input' : 'a'} ${v.dataType} ${v.isCollection ? 'collection' : 'variable'}`);
}

export function newFrame(host: FlowHost, flow: CompiledFlow, start: FrameStart = {}, inputs?: ReadonlyMap<string, Value>): Frame {
  const frame: Frame = { host, flow, slots: new Array(flow.slots).fill(null), record: start.record, prior: start.prior, recordWritable: start.recordWritable ?? false, recordIsCopy: start.recordIsCopy ?? false };
  [...flow.def.variables.values()].forEach((v, i) => {
    const given = v.isInput ? inputs?.get(v.name.toLowerCase()) : undefined;
    if (given !== undefined) frame.slots[i] = given;
    else if (v.value) frame.slots[i] = defaultOf(frame, v);
  });
  return frame;
}

export function interviewFrame(host: FlowHost, flow: CompiledFlow, inputs: ReadonlyMap<string, Value>): Frame {
  return newFrame(host, flow, {}, inputs);
}

export function declaredOutputs(frame: Frame): Map<string, Value> {
  const variables = [...frame.flow.def.variables.values()];
  return new Map(variables.flatMap((v, i): [string, Value][] => (v.isOutput ? [[v.name, frame.slots[i]!]] : [])));
}

export function outputsOf(frame: Frame): Map<string, Value> {
  return new Map([...declaredOutputs(frame)].map(([name, value]) => [name.toLowerCase(), value]));
}
