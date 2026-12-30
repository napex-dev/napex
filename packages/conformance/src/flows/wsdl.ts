// What a flow may hold, read from the Metadata API's WSDL: every type a Flow reaches, its fields in file order with the inherited ones first, and the values of each enum.

import { childrenNamed, parseXml, type XmlNode } from '@napex/schema';

export interface FormatField {
  name: string;
  type: string;
  required?: true;
  many?: true;
  filledIn?: true;
}

export interface FlowFormat {
  apiVersion: string;
  types: Record<string, FormatField[]>;
  enums: Record<string, string[]>;
}

const ROOT = 'Flow';
const UNNAMED = new Set(['FlowStart', 'FlowScreenField', 'FlowScheduledPath', 'FlowWaitEvent', 'FlowTransformValueAction']);
const LAYOUT = new Set(['locationX', 'locationY']);

function descendants(node: XmlNode, name: string): XmlNode[] {
  return node.children.flatMap((c) => (c.name === name ? [c] : descendants(c, name)));
}

const bare = (type: string): string => type.replace(/^\w+:/, '');

function ownField({ attrs }: XmlNode): FormatField {
  return {
    name: attrs.name!,
    type: bare(attrs.type!),
    ...(attrs.minOccurs !== '0' && { required: true as const }),
    ...(attrs.maxOccurs === 'unbounded' && { many: true as const }),
  };
}

function asOrgsWriteIt(type: string, fields: FormatField[]): FormatField[] {
  const named = !UNNAMED.has(type) && fields.some((f) => f.name === 'name');
  const placed = fields.some((f) => LAYOUT.has(f.name));
  return fields.map((f) => {
    if (LAYOUT.has(f.name)) return { ...f, filledIn: true };
    if (f.name === 'defaultConnectorLabel') return { ...f, filledIn: true };
    if (f.name === 'name' && named) return { ...f, required: true };
    return f.name === 'label' && named && (placed || f.required) ? { ...f, filledIn: true } : f;
  });
}

export function formatOfWsdl(wsdl: string): FlowFormat {
  const apiVersion = /Metadata API version ([\d.]+)/.exec(wsdl)?.[1];
  if (!apiVersion) throw new Error('this is not the WSDL of the Metadata API: it names no version');
  const schema = descendants(parseXml(wsdl, 'wsdl'), 'xsd:schema')[0];
  if (!schema) throw new Error('the WSDL holds no schema');
  const named = (kind: string) => new Map(childrenNamed(schema, kind).map((n) => [n.attrs.name!, n]));
  const [complex, simple] = [named('xsd:complexType'), named('xsd:simpleType')];
  const format: FlowFormat = { apiVersion, types: {}, enums: {} };
  const fieldsOf = (name: string): FormatField[] => {
    const node = complex.get(name);
    if (!node) throw new Error(`the WSDL has no type ${name}`);
    const base = descendants(node, 'xsd:extension')[0]?.attrs.base;
    const inherited = base ? fieldsOf(bare(base)) : [];
    return [...inherited, ...descendants(node, 'xsd:element').map(ownField).filter((f) => !inherited.some((i) => i.name === f.name))];
  };
  const reach = (name: string): void => {
    if (format.types[name] || format.enums[name]) return;
    if (simple.has(name)) {
      format.enums[name] = descendants(simple.get(name)!, 'xsd:enumeration').map((v) => v.attrs.value!);
      return;
    }
    if (!complex.has(name)) return;
    const fields = (format.types[name] = asOrgsWriteIt(name, fieldsOf(name)));
    for (const { type } of fields) reach(type);
  };
  reach(ROOT);
  return format;
}
