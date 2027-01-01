// The automations an org starts on a save or an event and Napex does not run: what each is called in a Gap, and those an object has (docs/explanation/design/saves.md).

import type { Leavable } from './gap.ts';
import { leavable } from './left-out.ts';
import { feature, platformName, type Feature } from './feature.ts';
import type { SObjectDescribe } from './sobject-schema.ts';

const UNBUILT = {
  assignmentRules: 'assignment rule',
  autoResponseRules: 'auto-response rule',
  escalationRules: 'escalation rule',
  processes: 'Process Builder process',
  entitlementProcesses: 'entitlement process',
  eventProcesses: 'Process Builder process',
} as const satisfies Partial<Record<keyof SObjectDescribe, string>>;

export type UnbuiltAutomation = keyof typeof UNBUILT;

export function leavableAutomation(kind: UnbuiltAutomation, name: string, object: string): Leavable {
  switch (kind) {
    case 'assignmentRules':
      return leavable('AssignmentRule', `${object}.${name}`);
    case 'autoResponseRules':
      return leavable('AutoResponseRule', `${object}.${name}`);
    case 'escalationRules':
      return leavable('EscalationRule', `${object}.${name}`);
    case 'entitlementProcesses':
      return leavable('EntitlementProcess', name);
    case 'processes':
    case 'eventProcesses':
      return leavable('Flow', name);
  }
}

export const UNBUILT_AUTOMATIONS = Object.keys(UNBUILT) as UnbuiltAutomation[];

export const automationNamed = (kind: UnbuiltAutomation, name: string, object: string): string => `${UNBUILT[kind]} ${name} on ${object}`;

export const unbuiltAutomationsOf = (d: Pick<SObjectDescribe, 'name' | UnbuiltAutomation>): Feature[] =>
  UNBUILT_AUTOMATIONS.flatMap((kind) => (d[kind] ?? []).map(({ name }) => feature`${platformName(UNBUILT[kind])} ${name} on ${d.name}`));
