// Flow runner: the Delete Records element for the records of a variable: the interviews that reach it together delete in one DML statement (case dml/174).

import type { FlowElement } from '@napex/mirror';
import type { Build } from './compile.ts';
import type { Element } from './compiled.ts';
import { compileVariableDml } from './dml-batch.ts';

/** Only `inputReference` of a variable is built: the records the element's own filters find, `$Record` and an empty collection raise their gap when the item runs. */
export function compileRecordDelete(b: Build, el: FlowElement): Element {
  return compileVariableDml(b, el, { statement: 'delete', label: 'Delete Records', unbuilt: ['filters', 'faultConnector'] });
}
