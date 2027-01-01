// What a save needs from whatever runs it: the org run, the schema, and the ports that run triggers and flows (docs/explanation/design/saves.md).

import type { Census, EventFlowRun, LeavesOut, OrgSettings, RecordFlowFailure, RecordFlowRun, RunnableTrigger, SObjectDescribe, SourceLoc, TriggerEvent, UnbuiltFlowStart, Value } from '@napex/apex-model';
import type { Caller } from '../access/index.ts';
import type { FormulaHost } from '../formulas/index.ts';
import type { OrgRun } from '../records/index.ts';

export interface TriggerPort {
  on(object: string, event: TriggerEvent): RunnableTrigger[];
}

export interface FlowPort {
  run(run: RecordFlowRun): RecordFlowFailure[];
  runOnEvents(run: EventFlowRun): number[];
  unbuiltActs(start: UnbuiltFlowStart): boolean;
}

export interface SaveHost {
  readonly run: OrgRun;
  readonly loc: SourceLoc;
  readonly census?: Census;
  readonly caller: Caller;
  readonly formulas: FormulaHost;
  readonly triggers: TriggerPort;
  readonly flows: FlowPort | undefined;
  readonly trace?: (line: string) => void;
  leavesOut: LeavesOut;
  sobject(name: string): SObjectDescribe | undefined;
  orgSettings(): OrgSettings;
  orgHolds(id: string): boolean;
  runningTest(): boolean;
  hidesFields(): boolean;
  textOf(value: Value): string;
  equals(a: Value, b: Value): boolean;
}

export interface DeliveryHost extends Pick<SaveHost, 'loc' | 'census' | 'triggers' | 'flows' | 'leavesOut'> {
  freshStatics(): void;
  warn(message: string): void;
}

export type SchemaLookup = Pick<SaveHost, 'sobject'>;
