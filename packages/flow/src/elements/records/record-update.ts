// Flow runner: the Update Records element for the records of a variable: the interviews that reach it together update in one DML statement (case dml/174).

import { childText, hasChild, type FlowElement } from '@napex/schema';
import type { Build, Element } from '../../running/compiled.ts';
import { compileVariableDml } from '../../running/dml-batch.ts';
import { compileFilteredUpdate } from './record-update-filtered.ts';
import { compileRelatedUpdate } from './record-update-related.ts';
import { compileTriggeringUpdate } from './record-update-triggering.ts';

export function compileRecordUpdate(b: Build, el: FlowElement): Element {
  const input = childText(el.node, 'inputReference');
  if (hasChild(el.node, 'filters')) return compileFilteredUpdate(b, el);
  if (input?.toLowerCase() === '$record') return compileTriggeringUpdate(b, el);
  if (input?.toLowerCase().startsWith('$record.')) return compileRelatedUpdate(b, el);
  return compileVariableDml(b, el, { statement: 'update', label: 'Update Records', unbuilt: ['inputAssignments', 'faultConnector'] });
}
