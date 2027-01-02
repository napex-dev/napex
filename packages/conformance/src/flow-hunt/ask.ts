// The language of a flow hunt: `ask` states one small flow and the Apex runs over it, `child` is a flow another one calls, `needs` names metadata the org has to hold first.

import { flow, ref, type FlowPart, type FlowSpec } from '../flows/index.ts';

export { ref };

export interface Ask {
  ticket: number;
  spec: FlowSpec;
  runs: Record<string, string>;
  child: boolean;
  sharedNames: boolean;
}

export interface Metadata {
  path: string;
  type: string;
  member: string;
  xml: string;
}

type Part = Record<string, unknown>;

const PREFIX = 'Hq_';

const asked = new Map<string, Ask>();
const classes = new Map<string, string>();
const files = new Map<string, Metadata>();

export const everyAsk = (): Ask[] => [...asked.values()];

export const neededClasses = (): ReadonlyMap<string, string> => classes;

export const neededMetadata = (): Metadata[] => [...files.values()];

export function needs(named: { classes?: Record<string, string>; metadata?: readonly Metadata[] }): void {
  for (const [name, body] of Object.entries(named.classes ?? {})) classes.set(name, body);
  for (const one of named.metadata ?? []) files.set(one.member, one);
}

function add(ticket: number, name: string, parts: readonly object[], runs: Record<string, string>, isChild: boolean, sharedNames = false): string {
  const full = `${PREFIX}${ticket}_${name}`;
  if (asked.has(full.toLowerCase())) throw new Error(`two questions are named ${full}`);
  asked.set(full.toLowerCase(), { ticket, spec: flow(full, ...(parts as readonly FlowPart[])), runs, child: isChild, sharedNames });
  return full;
}

export const ask = (ticket: number, name: string, parts: readonly object[], runs: Record<string, string>): string => add(ticket, name, parts, runs, false);
export const askSharedName = (ticket: number, name: string, parts: readonly object[], runs: Record<string, string>): string => add(ticket, name, parts, runs, false, true);
export const child = (ticket: number, name: string, parts: readonly object[]): string => add(ticket, name, parts, {}, true);

export const v = (name: string, dataType: string, more: Part = {}): Part => ({ variables: [{ name, dataType, isInput: true, isOutput: true, ...more }] });
export const rec = (name: string, objectType: string, more: Part = {}): Part => v(name, 'SObject', { objectType, ...more });
export const list = (name: string, dataType: string, more: Part = {}): Part => v(name, dataType, { isCollection: true, ...more });
export const start = (connector: string): Part => ({ start: { connector } });
export const item = (assignToReference: string, value: unknown, operator = 'Assign'): Part => ({ assignToReference, operator, value });
export const assign = (name: string, assignmentItems: readonly Part[], connector?: string): Part => ({ assignments: [{ name, assignmentItems, ...(connector && { connector }) }] });
export const formula = (name: string, dataType: string, expression: string, more: Part = {}): Part => ({ formulas: [{ name, dataType, expression, ...(dataType === 'Number' || dataType === 'Currency' ? { scale: 4 } : {}), ...more }] });
export const template = (name: string, text: string): Part => ({ textTemplates: [{ name, isViewedAsPlainText: true, text }] });
export const cond = (leftValueReference: string, operator: string, rightValue: unknown): Part => ({ leftValueReference, operator, rightValue });

export const test = (conditions: readonly Part[], conditionLogic = 'and'): Part[] => [
  v('vOut', 'String', { value: 'false' }),
  start('D'),
  { decisions: [{ name: 'D', defaultConnectorLabel: 'no', rules: [{ name: 'R', conditionLogic, conditions, connector: 'Yes' }] }] },
  assign('Yes', [item('vOut', 'true')]),
];

export const set = (dataType: string, value: unknown, more: Part = {}): Part[] => [v('vOut', dataType, more), start('A'), assign('A', [item('vOut', value)])];

export const on = (object: string, triggerType: 'RecordBeforeSave' | 'RecordAfterSave', [field, value]: readonly [string, string], connector: string, more: Part = {}): Part => ({
  start: { connector, object, triggerType, recordTriggerType: 'Create', filterLogic: 'and', filters: [{ field, operator: 'EqualTo', value }], ...more },
});

export const FAULT = (then?: string): Part => assign('Fault', [item('vMsg', ref('$Flow.FaultMessage'))], then);
