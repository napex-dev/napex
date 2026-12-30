// The seam between a save and the Flow runner (spec #52): what the order of execution hands over to run the record-triggered flows of a phase.

import type { SObjectDescribe } from './sobject-schema.ts';
export type { EmailAlert } from './sobject-schema.ts';
import type { ApexObject, ApexType, Value } from './values.ts';

export interface RecordFlowRow {
  record: ApexObject;
  prior?: ApexObject;
}

export type FlowFormulaType = 'boolean' | 'string' | 'number' | 'date' | 'datetime';

const FORMULA_GLOBALS: ReadonlySet<string> = new Set(['$record', '$record__prior', '$flow', '$label', '$api', '$setup', '$user.id', '$profile.name']);

export const isGivenToFormula = (ref: string, entry: boolean): boolean => FORMULA_GLOBALS.has(ref.split('.')[0]!.toLowerCase()) || (!entry && FORMULA_GLOBALS.has(ref.toLowerCase()));

export function addressKind(entry: string): 'address' | 'wrong' | 'unrecorded' {
  if (!entry.includes('@') || entry.includes(';')) return 'wrong';
  return /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(entry) ? 'address' : 'unrecorded';
}

export interface FlowFormula {
  object?: SObjectDescribe;
  expression: string;
  type: FlowFormulaType;
  record?: ApexObject;
  elements?: Readonly<Record<string, { object: SObjectDescribe; record?: ApexObject }>>;
  prior?: ApexObject;
  entry?: boolean;
  formulas?: Readonly<Record<string, string>>;
  held?: Readonly<Record<string, { type: FlowFormulaType; value: () => Value }>>;
  what: string;
}

export interface RecordFlowRun {
  object: SObjectDescribe;
  phase: 'before' | 'after';
  event: 'insert' | 'update' | 'delete';
  flows: readonly string[];
  rows: readonly RecordFlowRow[];
  writesOneTwice?: true;
}

export interface EventFlowRun {
  flow: string;
  events: readonly ApexObject[];
}

export interface UnbuiltFlowStart {
  flow: string;
  object: SObjectDescribe;
  row: RecordFlowRow;
}

export interface RecordFlowError {
  code: string;
  message: string;
  fields: string[];
}

export interface RecordFlowFailure {
  row: number;
  errors: RecordFlowError[];
}

export type FlowInvocation = { outputs: ReadonlyMap<string, Value>; fault?: undefined } | { fault: { code: string; message: string; beforeStart?: true }; outputs?: undefined };

export interface InvocableParam {
  name: string;
  type: ApexType;
  required: boolean;
}

export interface InvocableAction {
  inputs: readonly InvocableParam[];
  outputs: readonly InvocableParam[];
  call(requests: readonly ReadonlyMap<string, Value>[]): ReadonlyMap<string, Value>[];
}

export interface InterviewState {
  flow: string;
  inputs: ReadonlyMap<string, Value>;
  outputs?: ReadonlyMap<string, Value>;
}

