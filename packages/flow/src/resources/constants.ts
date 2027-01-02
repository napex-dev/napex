// Flow runner: the constants a flow declares, as the inputs of an action and the values it compares take them, where other places stop.

import type { XmlNode } from '@napex/schema';
import { string, type Value } from '@napex/apex-model';
import type { Build, Read } from '../running/compiled.ts';
import { resourceNamed } from './flow-reference.ts';
import { literalNumber } from './number-text.ts';
import { compileValue } from './references.ts';

function constantLiteral(b: Build, name: string, dataType: string): XmlNode | undefined {
  const resource = resourceNamed(b.def, name);
  return resource?.kind === 'constant' && resource.constant.dataType === dataType ? resource.constant.literal : undefined;
}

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

function numberConstant(b: Build, name: string): Value | undefined {
  const held = constantLiteral(b, name, 'Number');
  return held?.name === 'numberValue' ? literalNumber(held.text) : undefined;
}

export function compileComparedValue(b: Build, element: string, node: XmlNode | undefined): Read {
  const lit = node?.children[0];
  const constant = lit?.name === 'elementReference' ? numberConstant(b, lit.text) : undefined;
  return constant ? () => constant : compileValue(b, element, node);
}
