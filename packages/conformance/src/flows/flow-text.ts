// A flow file as the spec that would write it: the short way to read a flow, and the start of a new one. It leaves the layout out.

import type { XmlNode } from '@napex/schema';
import { groupedBy } from '../hunt/by.ts';
import { CONNECTOR_TYPE, VALUE_TYPE, fieldOf, filledIn } from './flow-format.ts';
import { DEFAULTS } from './flow-spec.ts';

const WIDTH = 140;
const NUMBERS = new Set(['int', 'double']);
const quote = (text: string): string => `'${text.replaceAll('\\', '\\\\').replaceAll("'", "\\'").replaceAll('\n', '\\n').replaceAll('\r', '\\r')}'`;
const isPlainNumber = (text: string): boolean => text !== '' && String(Number(text)) === text;

function block(open: string, items: string[], close: string, indent: string): string {
  if (!items.length) return `${open}${close}`;
  const gap = open === '{' ? ' ' : '';
  const line = `${open}${gap}${items.join(', ')}${gap}${close}`;
  if (!line.includes('\n') && indent.length + line.length <= WIDTH) return line;
  return `${open}\n${items.map((item) => `${indent}  ${item},\n`).join('')}${indent}${close}`;
}

function shortForm(type: string, node: XmlNode): string | undefined {
  const [only, ...rest] = node.children;
  if (!only || rest.length) return undefined;
  if (type === CONNECTOR_TYPE && only.name === 'targetReference') return quote(only.text);
  if (type !== VALUE_TYPE) return undefined;
  if (only.name === 'elementReference') return `ref(${quote(only.text)})`;
  if (only.name === 'stringValue') return quote(only.text);
  if (only.name === 'booleanValue' && /^(true|false)$/.test(only.text)) return only.text;
  return only.name === 'numberValue' && isPlainNumber(only.text) ? only.text : undefined;
}

function textOf(type: string, node: XmlNode, indent: string): string {
  if (!node.children.length) {
    if (type === 'boolean') return node.text;
    return NUMBERS.has(type) && isPlainNumber(node.text) ? node.text : quote(node.text);
  }
  return shortForm(type, node) ?? block('{', fieldsText(type, node, `${indent}  `), '}', indent);
}

function fieldsText(type: string, node: XmlNode, indent: string): string[] {
  const own = node.children.find((c) => c.name === 'name')?.text;
  const shown = node.children.filter((c) => !fieldOf(type, c.name)?.filledIn || (!c.name.startsWith('location') && c.text !== filledIn(c.name, own)));
  return [...groupedBy(shown, (c) => c.name)].map(([name, items]) => {
    const field = fieldOf(type, name);
    if (!field?.many) return `${name}: ${textOf(field?.type ?? 'string', items[0]!, indent)}`;
    return `${name}: ${block('[', items.map((item) => textOf(field.type, item, `${indent}  `)), ']', indent)}`;
  });
}

export function specText(name: string, flow: XmlNode): string {
  const absent = Object.keys(DEFAULTS).filter((key) => !flow.children.some((c) => c.name === key)).map((key) => `${key}: undefined`);
  const body = `{\n${[...absent, ...fieldsText('Flow', flow, '  ')].map((f) => `  ${f},\n`).join('')}}`;
  const names = /\bref\(/.test(body) ? 'flow, ref' : 'flow';
  return `import { ${names} } from '@napex/conformance/flows';\n\nexport default flow(${quote(name)}, ${body});\n`;
}
