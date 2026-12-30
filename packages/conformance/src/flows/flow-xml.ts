// A flow spec as metadata and as a file: the short forms written out, and each type's fields in the order the org reads them.

import type { XmlNode } from '@napex/schema';
import { CONNECTOR_TYPE, FORMAT, VALUE_TYPE, filledIn } from './flow-format.ts';
import type { FlowSpec } from './flow-spec.ts';

const NAMESPACE = 'http://soap.sforce.com/2006/04/metadata';

type Fields = Readonly<Record<string, unknown>>;

const leaf = (name: string, text: string): XmlNode => ({ name, attrs: {}, children: [], text });

const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null;

function longForm(type: string, value: unknown): unknown {
  if (type === CONNECTOR_TYPE && typeof value === 'string') return { targetReference: value };
  if (type !== VALUE_TYPE) return value;
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'number') return { numberValue: value };
  return typeof value === 'boolean' ? { booleanValue: value } : value;
}

function withDefaults(type: string, fields: Fields): Fields {
  const missing = (FORMAT.types[type] ?? []).filter((f) => f.filledIn).map((f) => [f.name, filledIn(f.name, fields.name)]);
  return { ...Object.fromEntries(missing), ...fields };
}

function nodeOf(name: string, type: string, given: unknown): XmlNode {
  const value = longForm(type, given);
  if (!isFields(value)) return leaf(name, String(value));
  const fields = withDefaults(type, value);
  const known = FORMAT.types[type] ?? [];
  const unknown = Object.keys(fields).filter((key) => !known.some((f) => f.name === key));
  const children = [...known, ...unknown.map((key) => ({ name: key, type: 'string' }))].flatMap((f) => {
    const own = fields[f.name];
    if (own === undefined || own === null) return [];
    return (Array.isArray(own) ? (own as unknown[]) : [own]).map((item) => nodeOf(f.name, f.type, item));
  });
  return { name, attrs: {}, children, text: '' };
}

export const metadataOf = (spec: FlowSpec): XmlNode => nodeOf('Flow', 'Flow', spec.metadata);

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };
const escaped = (text: string): string => text.replace(/[&<>"']/g, (c) => ESCAPES[c]!);

function linesOf(node: XmlNode, indent: string): string[] {
  if (!node.children.length) return [`${indent}<${node.name}>${escaped(node.text)}</${node.name}>`];
  return [`${indent}<${node.name}>`, ...node.children.flatMap((c) => linesOf(c, `${indent}    `)), `${indent}</${node.name}>`];
}

export function xmlOf(flow: XmlNode): string {
  const [, ...inside] = linesOf(flow, '');
  return ['<?xml version="1.0" encoding="UTF-8"?>', `<Flow xmlns="${NAMESPACE}">`, ...inside, ''].join('\n');
}
