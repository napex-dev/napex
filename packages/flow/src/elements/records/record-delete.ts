// Flow runner: the Delete Records element for the records of a variable: the interviews that reach it together delete in one DML statement (case dml/174).

import type { FlowElement } from '@napex/schema';
import type { Build, Element } from '../../running/compiled.ts';
import { compileVariableDml } from '../../running/dml-batch.ts';

export function compileRecordDelete(b: Build, el: FlowElement): Element {
  return compileVariableDml(b, el, { statement: 'delete', label: 'Delete Records', unbuilt: ['filters', 'faultConnector'] });
}
