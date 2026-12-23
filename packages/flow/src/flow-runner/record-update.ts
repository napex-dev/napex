// Flow runner: the Update Records element for the records of a variable: the interviews that reach it together update in one DML statement (case dml/174).

import { childText, hasChild, type FlowElement } from '@napex/mirror';
import type { Build } from './compile.ts';
import type { Element } from './compiled.ts';
import { compileVariableDml } from './dml-batch.ts';
import { compileFilteredUpdate } from './record-update-filtered.ts';
import { compileTriggeringUpdate } from './record-update-triggering.ts';

/** Built: `inputReference` of a variable, `$Record` (with or without input assignments), and filters with input assignments (record-update-filtered.ts). The rest raises its gap when the item runs. */
export function compileRecordUpdate(b: Build, el: FlowElement): Element {
  const input = childText(el.node, 'inputReference');
  if (input?.toLowerCase() === '$record' && !hasChild(el.node, 'filters')) return compileTriggeringUpdate(b, el);
  if (hasChild(el.node, 'filters')) return compileFilteredUpdate(b, el);
  return compileVariableDml(b, el, { statement: 'update', label: 'Update Records', unbuilt: ['inputAssignments', 'faultConnector'] });
}
