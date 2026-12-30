// Flow runner: the constants a flow declares, as the inputs of an action and the values it compares take them, where other places stop.

import type { XmlNode } from '@napex/schema';
import { string, type Value } from '@napex/apex-model';
import type { Build, Read } from '../running/compiled.ts';
import { constantNamed } from './names.ts';
import { literalNumber } from './number-text.ts';
import { compileValue } from './references.ts';

const constantLiteral = (b: Build, name: string, dataType: string): XmlNode | undefined => constantNamed(b, name, dataType)?.children.find((c) => c.name === 'value')?.children[0];

function textConstant(b: Build, node: XmlNode | undefined): string | undefined {
  const lit = node?.children[0];
  const held = lit?.name === 'elementReference' ? constantLiteral(b, lit.text, 'String') : undefined;
  return held?.name === 'stringValue' ? held.text : undefined;
}

export const isEmptyConstant = (b: Build, node: XmlNode | undefined): boolean => textConstant(b, node) === '';

export function compileTextConstant(b: Build, node: XmlNode | undefined): Read | undefined {
  const text = textConstant(b, node);
  if (text === undefined) return undefined;
  const v = text === '' ? null : string(text);
  return () => v;
}

export function compileActionInput(b: Build, element: string, node: XmlNode | undefined): Read {
  const text = textConstant(b, node);
  if (text === undefined) return compileValue(b, element, node);
  const v = string(text);
  return () => v;
}

function numberConstant(b: Build, lower: string): Value | undefined {
  const held = constantLiteral(b, lower, 'Number');
  return held?.name === 'numberValue' ? literalNumber(held.text) : undefined;
}

export function compileComparedValue(b: Build, element: string, node: XmlNode | undefined): Read {
  const lit = node?.children[0];
  const lower = lit?.name === 'elementReference' ? lit.text.toLowerCase() : undefined;
  const constant = lower === undefined ? undefined : numberConstant(b, lower);
  return constant ? () => constant : compileValue(b, element, node);
}
