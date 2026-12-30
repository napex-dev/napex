// What is wrong with a flow that needs no org to tell: names the format lacks, values an enum refuses, and references to nothing in the flow.

import type { XmlNode } from '@napex/schema';
import { FORMAT, VALUE_TYPE, fieldOf } from './flow-format.ts';
import { groupedBy } from '../hunt/by.ts';
import { closest } from './closest.ts';

const REFERENCES = new Set(['elementReference', 'targetReference', 'assignToReference', 'leftValueReference', 'collectionReference', 'inputReference', 'outputReference', 'assignNextValueToReference', 'startElementReference']);

const NUMBER = /^-?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/;
const PRIMITIVES: Record<string, { form: RegExp; says: string }> = {
  boolean: { form: /^(true|false)$/, says: 'true or false' },
  int: { form: /^-?\d+$/, says: 'a whole number' },
  double: { form: NUMBER, says: 'a number' },
  date: { form: /^\d{4}-\d{2}-\d{2}$/, says: 'a date as 2026-01-31' },
  dateTime: { form: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[-+]\d{2}:?\d{2})$/, says: 'a moment as 2026-01-31T12:00:00.000Z' },
  time: { form: /^\d{2}:\d{2}:\d{2}(\.\d+)?Z?$/, says: 'a time as 12:00:00.000Z' },
};

const nameOf = (node: XmlNode): string | undefined => node.children.find((c) => c.name === 'name')?.text;

function* walk(node: XmlNode, type: string, path: string): Generator<{ node: XmlNode; type: string; path: string }> {
  yield { node, type, path };
  for (const [name, own] of groupedBy(node.children, (c) => c.name)) {
    const field = fieldOf(type, name);
    for (const [i, child] of own.entries()) yield* walk(child, field?.type ?? '', `${path}${path && '.'}${name}${field?.many ? `[${nameOf(child) ?? i}]` : ''}`);
  }
}

function shapeProblems(node: XmlNode, type: string): string[] {
  const values = FORMAT.enums[type];
  if (values?.length) return values.includes(node.text) ? [] : [`'${node.text}' is no ${type}${closest(node.text, values)}`];
  const primitive = PRIMITIVES[type];
  if (primitive) return primitive.form.test(node.text) ? [] : [`'${node.text}' is not ${primitive.says}`];
  const fields = FORMAT.types[type];
  if (!fields) return [];
  const problems: string[] = [];
  if (node.text.trim()) problems.push(`takes fields of ${type}, not the text '${node.text.trim()}'`);
  const seen = groupedBy(node.children, (c) => c.name);
  for (const [name, own] of seen) {
    const field = fields.find((f) => f.name === name);
    if (!field) problems.push(`${type} has no field ${name}${closest(name, fields.map((f) => f.name))}`);
    else if (!field.many && own.length > 1) problems.push(`${name} is given ${own.length} times, and ${type} takes one`);
    const at = own.map((c) => node.children.indexOf(c));
    if (field?.many && at.at(-1)! - at[0]! >= own.length) problems.push(`the ${name} do not stand together: the org refuses "Element ${name} is duplicated"`);
  }
  for (const { name, required } of fields) if (required && !seen.has(name) && !(/label$/i.test(name) && isElement(type))) problems.push(`${name} is missing`);
  return problems;
}

const ELEMENT_NAME = /^[a-z](_?[a-z0-9])*$/i;
const LONGEST_NAME = 80;
const VALUES = ['stringValue', 'numberValue', 'booleanValue', 'dateValue', 'dateTimeValue', 'timeValue', 'elementReference'];

const isElement = (type: string): boolean => fieldOf(type, 'name') !== undefined && fieldOf(type, 'description') !== undefined;
const has = (node: XmlNode, name: string): boolean => node.children.some((c) => c.name === name);

function elementProblems(node: XmlNode, type: string, taken: Map<string, XmlNode>): string[] {
  const problems: string[] = [];
  const name = nameOf(node);
  if (type === VALUE_TYPE) {
    const given = VALUES.filter((v) => has(node, v));
    if (given.length > 1) problems.push(`takes one value, not ${given.join(' and ')}`);
  }
  if (!isElement(type) || name === undefined) return problems;
  if (!ELEMENT_NAME.test(name)) problems.push(`the name ${name} must begin with a letter and hold letters, digits and single underscores, none at the end`);
  if (name.length > LONGEST_NAME) problems.push(`the name has ${name.length} characters, and ${LONGEST_NAME} is the most`);
  if (taken.get(name.toLowerCase()) !== node) problems.push(`the name ${name} is taken: elements, outcomes and resources share their names, in any letter case`);
  for (const label of ['label', 'defaultConnectorLabel']) if (fieldOf(type, label)?.filledIn && !has(node, label)) problems.push(`${label} is missing`);
  return problems;
}

function startProblems(flow: XmlNode): string[] {
  const start = flow.children.find((c) => c.name === 'start');
  const starts = has(flow, 'startElementReference') || (start && (has(start, 'connector') || has(start, 'scheduledPaths')));
  const active = flow.children.some((c) => c.name === 'status' && c.text === 'Active');
  return active && !starts ? ["start: nothing is connected to it: start: { connector: 'First_Element' }"] : [];
}

export function problemsOf(flow: XmlNode): string[] {
  const nodes = [...walk(flow, 'Flow', '')];
  const taken = new Map<string, XmlNode>();
  for (const { node, type } of nodes) {
    const name = isElement(type) ? nameOf(node)?.toLowerCase() : undefined;
    if (name && !taken.has(name)) taken.set(name, node);
  }
  const names = [...taken.values()].map((node) => nameOf(node)!);
  const found = nodes.flatMap(({ node, type, path }) => {
    const problems = [...shapeProblems(node, type), ...elementProblems(node, type, taken)];
    const root = node.text.split(/[.[]/)[0]!;
    if (REFERENCES.has(node.name) && root && !root.startsWith('$') && !taken.has(root.toLowerCase())) problems.push(`nothing in the flow is named ${root}${closest(root, names)}`);
    return problems.map((problem) => `${path || 'the flow'}: ${problem}`);
  });
  return [...startProblems(flow), ...found];
}
