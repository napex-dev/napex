// The seam between a save and the Flow runner (spec #52): what the order of execution hands over to run the record-triggered flows of a phase.

import type { NativeContext } from './index.ts';
import type { Query } from './query.ts';
import type { SObjectDescribe } from './sobject-schema.ts';
import type { ApexObject, ApexType, Value } from './values.ts';

/** One row of a save as a record-triggered flow sees it. */
export interface RecordFlowRow {
  /** `$Record`: the trigger copy of the row. A before-save flow writes to it, and what it writes is what the save stores. */
  record: ApexObject;
  /** `$Record__Prior`: the stored row at the start of the save attempt; none for an insert. */
  prior?: ApexObject;
}

/** An email alert of source, as far as a flow's Email Alert action needs it. */
export interface EmailAlert {
  name: string;
  /** The template as the alert names it, `<Folder>/<DeveloperName>`; none when the alert has none. */
  template?: string;
  /** Whether the template is in the source folders too. */
  templateInSource: boolean;
}

/** The result types a flow's formula and its entry condition can have. */
export type FlowFormulaType = 'boolean' | 'string' | 'number' | 'date' | 'datetime';

/** A formula of a flow, written as the flow writes it (`{!$Record.Amount__c} > 100`), over the record of one interview. */
export interface FlowFormula {
  object: SObjectDescribe;
  expression: string;
  type: FlowFormulaType;
  /** `$Record`; none in an autolaunched flow, whose formulas read only `elements`. */
  record?: ApexObject;
  /** The Get Records elements the formula reads (`{!Get_X.Id}`), by lower-cased name: the object, and the record the element found (none when it found nothing). */
  elements?: Readonly<Record<string, { object: SObjectDescribe; record?: ApexObject }>>;
  /** `$Record__Prior`: none for a created record. */
  prior?: ApexObject;
  /** The flow's other formulas by lower-cased name, for a merge field that reads one (`{!Suffix}`). */
  formulas?: Readonly<Record<string, string>>;
  /** The flow and what in it is evaluated, for a gap's message: `flow Sb_Entry_Gated, its entry conditions`. */
  what: string;
}

/** What a flow does through the save and the formula engine, which only the standard library owns. One member per line. */
export interface FlowServices {
  /** Inserts the rows as one DML statement under all or none. */
  insert(ctx: NativeContext, rows: ApexObject[]): void;
  /** Updates the rows (each has its Id) as one DML statement under all or none. */
  update(ctx: NativeContext, rows: ApexObject[]): void;
  /** Deletes the rows (each has its Id) as one DML statement under all or none. */
  delete(ctx: NativeContext, rows: ApexObject[]): void;
  /** Runs a query as Apex's inline SOQL does, counted against the limits; the rows it found. */
  query(ctx: NativeContext, query: Query): ApexObject[];
  /** Queries of one object that differ in their filters only (the Get Records of interviews of one save): counted as the one query the org makes for all of them; each query's own rows. */
  queryMany(ctx: NativeContext, queries: readonly Query[]): ApexObject[][];
  /** The value of a flow formula by the formula engine; a gap for what the engine cannot do (flow variables, other resources). */
  evaluateFormula(ctx: NativeContext, formula: FlowFormula): Value;
  /** `$Flow.CurrentDate` (a Date: today in the running user's time zone) and `$Flow.CurrentDateTime` (now). */
  flowClock(ctx: NativeContext): { date: Value; datetime: Value };
  /** `$UserRole.<field>`: the field of the running user's role (the `runAs` user's inside a block), null when the user has no role. */
  userRoleField(ctx: NativeContext, field: string): Value;
}

/** The record-triggered flows of one object that run in one phase of one save, with the rows of that save. */
export interface RecordFlowRun {
  services: FlowServices;
  object: SObjectDescribe;
  phase: 'before' | 'after';
  event: 'insert' | 'update' | 'delete';
  /** The API names of the flows that run, in the order they run. */
  flows: readonly string[];
  rows: readonly RecordFlowRow[];
}

/** One error a flow gives a row: its status code, its message, and the field it is on (none for the record). */
export interface RecordFlowError {
  code: string;
  message: string;
  fields: string[];
}

/** A row the flows failed: the save of that row fails with the errors of each flow in turn, the one of a fault no fault path handled (case dml/180) or the messages of the Custom Error elements its interview reached (cases dml/364, 366). */
export interface RecordFlowFailure {
  /** The row's position in `RecordFlowRun.rows`. */
  row: number;
  errors: RecordFlowError[];
}

/** What a flow run as an invocable action gave back: the output variables by the name the flow declares, or the fault no fault path handled (case core/049). */
export type FlowInvocation = { outputs: ReadonlyMap<string, Value>; fault?: undefined } | { fault: { code: string; message: string }; outputs?: undefined };

/** The Flow runner as the order of execution reaches it. The package that implements it depends on the plugin API only. */
export interface FlowRunnerPort {
  /** Runs a new interview of the flow of this name, as `Invocable.Action` does: with the inputs an Apex `Map<String, Object>` holds, and a fault no fault path handles returned, not thrown. Undefined when the project has no flow of the name. */
  invokeFlow(ctx: NativeContext, name: string, inputs: Value, services: FlowServices): FlowInvocation | undefined;
  /** A new interview of an active flow, with the inputs an Apex `Map<String, Object>` holds (null for none); undefined when the project has no active flow of this name. */
  newInterview(ctx: NativeContext, name: string, inputs: Value): InterviewState | undefined;
  /** Runs the interview's flow to its end and sets its `outputs`. A gap is thrown when reached. */
  startInterview(ctx: NativeContext, interview: InterviewState, services: FlowServices): void;
  /** Runs each named flow for every row, one flow after the other, and the interviews of a flow in step. A gap is thrown when reached. A row whose interview faulted, or that a Custom Error refused, is returned with the errors of every flow: it still runs the flows after. */
  runRecordFlows(ctx: NativeContext, run: RecordFlowRun): RecordFlowFailure[];
}

/** One input or output of an invocable method, as a flow names it: an @InvocableVariable of the request or result class, or the method's one parameter or result. */
export interface InvocableParam {
  name: string;
  /** The Apex type of the value the method takes or gives. */
  type: ApexType;
  /** `required=true` on an input's @InvocableVariable. */
  required: boolean;
}

/** A user class's @InvocableMethod, called as an Apex action of a flow (NativeContext.invocable). */
export interface InvocableAction {
  inputs: readonly InvocableParam[];
  outputs: readonly InvocableParam[];
  /**
   * One call of the method with one request per interview, each holding its inputs by name (an input left out is null). Returns
   * one result per request, each holding its outputs by name. An exception of the method is thrown as it is.
   */
  call(requests: readonly ReadonlyMap<string, Value>[]): ReadonlyMap<string, Value>[];
}

/** The interview state a `Flow.Interview` object keeps in `native`. */
export interface InterviewState {
  /** The flow's API name as the flow source spells it. */
  flow: string;
  /** The values the caller gave, by lowercase name: one for a name the flow does not declare as input is ignored. */
  inputs: ReadonlyMap<string, Value>;
  /** The output variables by lowercase name; undefined until `start()` has run. */
  outputs?: ReadonlyMap<string, Value>;
}

