// Flow runner: what an interview needs of the program that runs it. The project connects the real one; tests give a fake (fake-flow-host.ts).

import type { ApexObject, Census, FlowFormula, InvocableAction, LeavesOut, LoggedEmail, LogRefusal, Query, RenderedEmail, SObjectDescribe, SourceLoc, Value } from '@napex/apex-model';

export type Statement = 'insert' | 'update' | 'delete';

export interface FailedRow {
  index: number;
  code: string;
  message: string;
}

interface FlowSaving {
  save(statement: Statement, rows: ApexObject[]): FailedRow[];
}

interface FlowQuerying {
  queryMany(queries: readonly Query[]): ApexObject[][];
  hasOrgWideAddress(address: string): boolean;
  idsOf(object: string): string[];
}

interface FlowFormulas {
  evaluateFormula(formula: FlowFormula): Value;
  clock(): { date: Value; datetime: Value };
  timeZone(): string;
  userLocale(): { locale: string; language: string };
  companyCurrency(): string;
  userId(): Value;
  userRoleField(field: string): Value;
}

export interface FlowHost extends FlowSaving, FlowQuerying, FlowFormulas {
  readonly loc: SourceLoc;
  readonly census: Census | undefined;
  checkStop(): void;
  leavesOut: LeavesOut;
  sobject(name: string): SObjectDescribe | undefined;
  sobjectByKeyPrefix(prefix: string): SObjectDescribe | undefined;
  customLabel(name: string): string | undefined;
  invocable(className: string): InvocableAction | undefined;
  logEmail(mail: LoggedEmail): LogRefusal | null;
  renderEmailTemplate(templateId: string, whoId: string | null, whatId: string | null): RenderedEmail;
  listOf(object: string, rows: ApexObject[]): Value;
  typedList(type: string, items: Value[]): Value;
  countDml(rows: number): void;
  countDmlRows(rows: number): void;
  entriesOf(map: Value): [Value, Value][];
  textOf(value: Value): string;
  equals(a: Value, b: Value): boolean;
  undoneIfItFails<T>(work: () => T): T;
  warn(message: string): void;
  runningTest(): boolean;
}
