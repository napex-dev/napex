// What an agent writes instead of flow XML: `flow(name, ...parts)` joins typed parts, `ref` names a resource where a plain value would be a literal, `each` makes a part for every question, `route` picks an element by a mode.

import type { Flow, FlowDecision, FlowElementReferenceOrValue } from './flow-types.ts';

export type FlowPart = Partial<Flow>;

export interface FlowSpec {
  name: string;
  metadata: FlowPart;
}

export const DEFAULTS = { apiVersion: '62.0', processType: 'AutoLaunchedFlow', status: 'Active' } as const satisfies FlowPart;

export const ref = (elementReference: string): FlowElementReferenceOrValue => ({ elementReference });

export const each = <T>(all: readonly T[], partOf: (one: T) => FlowPart): FlowPart[] => all.map(partOf);

export function flow(name: string, ...parts: readonly FlowPart[]): FlowSpec {
  const joined: Record<string, unknown> = {};
  for (const [key, value] of parts.flatMap((part) => Object.entries(part))) {
    const before = joined[key];
    if (Array.isArray(before) && Array.isArray(value)) joined[key] = [...(before as unknown[]), ...(value as unknown[])];
    else if (before === undefined || before === value) joined[key] = value;
    else throw new Error(`flow ${name}: two parts give ${key}. Only a list of elements can come from several parts`);
  }
  return { name, metadata: { ...DEFAULTS, label: name.replaceAll('_', ' '), ...joined } };
}

export function route(name: string, on: string, targets: Readonly<Record<string, string>>): FlowDecision {
  return {
    name,
    defaultConnectorLabel: 'No mode',
    rules: Object.entries(targets).map(([mode, connector]) => ({
      name: `Is_${mode}`,
      conditionLogic: 'and',
      conditions: [{ leftValueReference: on, operator: 'EqualTo', rightValue: mode }],
      connector,
    })),
  };
}
