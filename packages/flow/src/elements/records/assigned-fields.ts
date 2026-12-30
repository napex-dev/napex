// Flow runner: the fields a Create or Update Records element assigns (`inputAssignments`), each with the reader of its value and where that value comes from.

import { childText, childrenNamed, type FlowElement } from '@napex/schema';
import type { Build, Origin, Read } from '../../running/compiled.ts';
import { originOf } from '../../resources/converted-text.ts';
import { compileValue } from '../../resources/references.ts';

export interface AssignedField {
  field: string;
  read: Read;
  origin: Origin | undefined;
}

export const compileAssignedFields = (b: Build, el: FlowElement): AssignedField[] =>
  childrenNamed(el.node, 'inputAssignments').map((a) => {
    const value = a.children.find((c) => c.name === 'value');
    return { field: childText(a, 'field') ?? '', read: compileValue(b, el.name, value), origin: originOf(b, value) };
  });
