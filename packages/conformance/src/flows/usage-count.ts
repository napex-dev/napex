// How many flows of a folder use each field and each enum value: only counts of the format's own names, so nothing of a flow's content leaves it.

import { parseXml, type XmlNode } from '@napex/schema';
import { FORMAT, fieldOf, type FlowUsage } from './flow-format.ts';

function usedIn(node: XmlNode, type: string, fields: Set<string>, values: Set<string>): void {
  for (const child of node.children) {
    const field = fieldOf(type, child.name);
    if (!field) continue;
    fields.add(`${type}.${child.name}`);
    if (FORMAT.enums[field.type]?.includes(child.text)) values.add(`${type}.${child.name}=${child.text}`);
    usedIn(child, field.type, fields, values);
  }
}

export function useOf(flow: XmlNode): { fields: Set<string>; values: Set<string> } {
  const use = { fields: new Set<string>(), values: new Set<string>() };
  usedIn(flow, 'Flow', use.fields, use.values);
  return use;
}

const counted = (sets: readonly Set<string>[]): Record<string, number> => {
  const counts = new Map<string, number>();
  for (const name of sets.flatMap((s) => [...s])) counts.set(name, (counts.get(name) ?? 0) + 1);
  return Object.fromEntries([...counts].sort(([a], [b]) => a.localeCompare(b)));
};

export function usageOf(flows: readonly string[]): FlowUsage {
  const used = flows.map((source) => useOf(parseXml(source)));
  return { flows: flows.length, fields: counted(used.map((u) => u.fields)), values: counted(used.map((u) => u.values)) };
}
