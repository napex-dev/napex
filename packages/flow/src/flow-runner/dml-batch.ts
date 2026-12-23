// Flow runner: what the DML elements share: the batch that saves the rows of every interview waiting at the element in one statement, and Update and Delete Records of a variable's records.

import { childText, hasChild, type FlowElement } from '@napex/mirror';
import type { ApexObject } from '@napex/plugin-api';
import { recordsIn } from './collections.ts';
import type { Build } from './compile.ts';
import type { Batch, Element, Entry } from './compiled.ts';
import { faulting, type Doing } from './fault.ts';
import { flowGap } from './gap.ts';
import { compileRead } from './references.ts';

/** The statement a DML element makes: a `FlowServices` member. */
export type Statement = 'insert' | 'update' | 'delete';

/**
 * The batch of a DML element: the rows of all waiting interviews saved as one statement. A failed save is the element's fault (fault.ts);
 * `doing` is what the flow tried (`create records`), undefined where the failure text is unrecorded, which raises a gap. `saved` runs
 * for the interviews whose rows were saved.
 */
export function dmlBatch(element: string, statement: Statement, doing: Doing | undefined, saved?: (entries: Entry<ApexObject[]>[]) => void): Batch<ApexObject[]> {
  return {
    perform(entries) {
      const first = entries[0]!.frame;
      faulting(entries, element, doing, (saving) => first.services![statement](first.ctx, saving.flatMap((e) => e.request)));
      saved?.(entries.filter((e) => !e.fault));
    },
  };
}

/**
 * Update or Delete Records of `inputReference`, a variable's records. A filter, a fault connector (and, for Update, assigned fields),
 * `$Record` and, for Delete, an empty collection are not built: each raises its gap when the element runs. What the org says when such a save fails
 * inside a flow is unrecorded: the failed save is a gap.
 */
export function compileVariableDml(b: Build, el: FlowElement, spec: { statement: 'update' | 'delete'; label: string; unbuilt: string[] }): Element {
  const input = childText(el.node, 'inputReference');
  const unbuilt = spec.unbuilt.find((tag) => hasChild(el.node, tag)) ?? (/^\$record/i.test(input ?? '$record') ? 'inputReference ' + (input ?? 'none') : undefined);
  const read = input && !unbuilt ? compileRead(b, el.name, input) : undefined;
  const next = b.link(el.node);
  const batch = dmlBatch(el.name, spec.statement, undefined);
  return {
    name: el.name,
    run(fr) {
      if (unbuilt || !read) throw flowGap(fr, el.name, `${spec.label} with ${unbuilt ?? 'no inputReference'}`);
      if (!fr.services) throw flowGap(fr, el.name, `${spec.label} in a flow that runs without the save`);
      const rows = recordsIn(read(fr));
      if (!rows.length) {
        // Update Records of no record saves nothing and the flow goes on (case dml/242); Delete Records of none is unrecorded.
        if (spec.statement === 'update') return next();
        throw flowGap(fr, el.name, `${spec.label} of no record`);
      }
      return { batch, request: rows, then: next() };
    },
  };
}
