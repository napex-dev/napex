// Flow runner: the state of one run of a compiled flow, for a record-triggered flow, an Apex start and a subflow alike: how it is made, and the outputs it hands back.

import type { FlowVariable } from '@napex/schema';
import { asString, decimal, type ApexObject, type Value } from '@napex/apex-model';
import { itemsOf } from '../resources/collections.ts';
import { dayOf } from '../resources/field-write.ts';
import { doubleForm } from '../resources/number-scale.ts';
import { withoutText } from '../resources/number-text.ts';
import { isDate, isNumber } from '../resources/variable-types.ts';
import type { CompiledFlow, Frame } from './compiled.ts';
import type { FlowHost } from './host.ts';
import { startVariables } from './variable-start.ts';

export interface FrameStart {
  record?: ApexObject;
  prior?: ApexObject;
  savedBeside?: Frame['savedBeside'];
  recordWritable?: boolean;
  recordIsCopy?: boolean;
  onEvent?: true;
}

export function newFrame(host: FlowHost, flow: CompiledFlow, start: FrameStart = {}, inputs?: ReadonlyMap<string, Value>): Frame {
  const frame: Frame = { host, flow, slots: new Array(flow.slots).fill(null), record: start.record, prior: start.prior, recordWritable: start.recordWritable ?? false, recordIsCopy: start.recordIsCopy ?? false, ...(start.savedBeside && { savedBeside: start.savedBeside }), ...(start.onEvent && { onEvent: true as const }) };
  startVariables(frame, inputs);
  return frame;
}

export function interviewFrame(host: FlowHost, flow: CompiledFlow, inputs: ReadonlyMap<string, Value>, caller?: Frame): Frame {
  const dates = new Set(caller && [...flow.def.variables.values()].filter(isDate).map((v) => v.name.toLowerCase()));
  const given = new Map([...inputs].map(([name, value]) => [name, dates.has(name) ? dayOf(value) : value]));
  return newFrame(host, flow, caller?.onEvent ? { onEvent: true } : {}, given);
}

function outputsBy(frame: Frame, nameOf: (v: FlowVariable) => string, number: (v: Value) => Value): Map<string, Value> {
  const variables = [...frame.flow.def.variables.values()];
  return new Map(variables.flatMap((v, i): [string, Value][] => {
    if (!v.isOutput) return [];
    const held = frame.slots[i]!;
    return [[nameOf(v), isNumber(v) ? number(held) : handedOut(frame, v, held)]];
  }));
}

const inLowerCase = (v: FlowVariable): string => v.name.toLowerCase();
const asReadByApex = (v: Value): Value => (v?.t === 'Decimal' ? decimal(doubleForm(v.v)) : v);

function handedOut(frame: Frame, v: FlowVariable, value: Value): Value {
  if (v.isCollection && v.objectType && value !== null) return frame.host.typedList(v.objectType, [...itemsOf(value)]);
  if (v.dataType !== 'String') return withoutText(value);
  return v.isCollection && value !== null ? frame.host.typedList('String', itemsOf(value).map(asString)) : asString(value);
}

export const declaredOutputs = (frame: Frame): Map<string, Value> => outputsBy(frame, (v) => v.name, asReadByApex);

export const outputsOf = (frame: Frame): Map<string, Value> => outputsBy(frame, inLowerCase, asReadByApex);

export const outputsToCaller = (frame: Frame): Map<string, Value> => outputsBy(frame, inLowerCase, withoutText);
