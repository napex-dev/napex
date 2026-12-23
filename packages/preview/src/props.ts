// The `@api` properties of a component, typed for the side panel's editors from its source and its meta file.

import { parse } from '@babel/parser';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Component } from './components.ts';

export type PropType = 'string' | 'number' | 'boolean' | 'json' | 'date' | 'datetime' | 'color' | 'unknown';

export interface Prop {
  name: string;
  type: PropType;
  label?: string;
  /** The value the component starts with when the source states it as a literal, as text. */
  default?: string;
  options?: string[];
}

const META_TYPES: Record<string, PropType> = { string: 'string', integer: 'number', decimal: 'number', double: 'number', boolean: 'boolean', date: 'date', datetime: 'datetime', color: 'color' };

/** recordId and objectApiName have their own fields in the panel, so they are not listed. */
const OWN_FIELDS = new Set(['recordId', 'objectApiName']);

export function propsOf(component: Component): { props: Prop[]; record: { recordId: boolean; objectApiName: boolean } } {
  const found = new Map<string, Prop>();
  const record = { recordId: false, objectApiName: false };
  const js = join(component.dir, `${component.name}.js`);
  for (const member of apiMembers(existsSync(js) ? js : join(component.dir, `${component.name}.ts`))) {
    const name: string = member.key.name ?? member.key.value;
    if (name === 'recordId') record.recordId = true;
    if (name === 'objectApiName') record.objectApiName = true;
    // A getter and its setter are one property, decorated on either.
    if (OWN_FIELDS.has(name) || found.has(name)) continue;
    found.set(name, { name, ...typeOf(member) });
  }
  for (const meta of component.properties) {
    const held = found.get(meta.name);
    if (!held) continue;
    const type = META_TYPES[(meta.type ?? '').toLowerCase()];
    if (type) held.type = type;
    if (meta.label) held.label = meta.label;
    if (meta.options) held.options = meta.options;
    if (meta.default !== undefined && held.default === undefined) held.default = meta.default;
  }
  return { props: [...found.values()], record };
}

/** The class members decorated `@api`, methods left out. A file that does not parse has none. */
function apiMembers(file: string): any[] {
  let ast;
  try {
    ast = parse(readFileSync(file, 'utf8'), { sourceType: 'module', plugins: file.endsWith('.ts') ? ['decorators-legacy', 'typescript'] : ['decorators-legacy'] });
  } catch {
    return [];
  }
  const out: any[] = [];
  for (const statement of ast.program.body as any[]) {
    const declaration = statement.type === 'ClassDeclaration' ? statement : statement.declaration;
    if (declaration?.type !== 'ClassDeclaration') continue;
    for (const member of declaration.body.body) {
      const api = member.decorators?.some((d: any) => d.expression.name === 'api');
      if (api && !(member.type === 'ClassMethod' && member.kind === 'method')) out.push(member);
    }
  }
  return out;
}

/** A TypeScript annotation's type, when it is one the panel has an editor for. */
const ANNOTATED: Record<string, PropType> = { TSStringKeyword: 'string', TSNumberKeyword: 'number', TSBooleanKeyword: 'boolean', TSArrayType: 'json', TSTypeLiteral: 'json' };

function typeOf(member: any): { type: PropType; default?: string } {
  const literal = typeOfLiteral(member.value);
  const annotated = ANNOTATED[member.typeAnnotation?.typeAnnotation?.type ?? member.returnType?.typeAnnotation?.type];
  return literal.type === 'unknown' && annotated ? { type: annotated } : literal;
}

function typeOfLiteral(node: any): { type: PropType; default?: string } {
  if (!node) return { type: 'unknown' };
  if (node.type === 'UnaryExpression' && node.operator === '-' && node.argument.type === 'NumericLiteral') return { type: 'number', default: String(-node.argument.value) };
  if (node.type === 'StringLiteral') return { type: 'string', default: node.value };
  if (node.type === 'NumericLiteral') return { type: 'number', default: String(node.value) };
  if (node.type === 'BooleanLiteral') return { type: 'boolean', default: String(node.value) };
  if (node.type === 'ArrayExpression' || node.type === 'ObjectExpression') return { type: 'json' };
  return { type: 'unknown' };
}
