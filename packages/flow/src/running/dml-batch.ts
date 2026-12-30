// Flow runner: what the DML elements share: the batch that saves the rows of every interview waiting at the element in one statement, and Update and Delete Records of a variable's records.

import { childText, hasChild, type FlowElement } from '@napex/schema';
import { findField, getField, sobjectOf, type ApexObject } from '@napex/apex-model';
import type { Statement } from './host.ts';
import { recordsIn } from '../resources/collections.ts';
import type { Batch, Build, Element, Entry } from './compiled.ts';
import { faulting, repeatedIdFault, type Doing } from './fault.ts';
import { flowGap, gapElement } from './gap.ts';
import { automaticOutput } from '../resources/automatic-output.ts';
import { compileRead } from '../resources/references.ts';

export function dmlBatch(element: string, statement: Statement, doing: Doing | undefined, settled?: (entries: Entry<ApexObject[]>[]) => void): Batch<ApexObject[]> {
  return {
    perform(entries) {
      const first = entries[0]!.frame;
      faulting(entries, element, doing, (saving) => first.host.save(statement, saving.flatMap((e) => e.request)));
      settled?.(entries);
    },
  };
}

export function compileVariableDml(b: Build, el: FlowElement, spec: { statement: 'update' | 'delete'; label: string; unbuilt: string[] }): Element {
  const input = childText(el.node, 'inputReference');
  const unbuilt = spec.unbuilt.find((tag) => hasChild(el.node, tag)) ?? (/^\$record/i.test(input ?? '$record') ? 'inputReference ' + (input ?? 'none') : undefined) ?? (automaticOutput(b, input!) ? `inputReference ${input}, an output stored under an element's name` : undefined);
  const read = input && !unbuilt ? compileRead(b, el.name, input) : undefined;
  const next = b.link(el.node);
  const batch = dmlBatch(el.name, spec.statement, undefined);
  if (!read) return gapElement(b, el.name, `${spec.label} with ${unbuilt ?? 'no inputReference'}`);
  return {
    name: el.name,
    run(fr) {
      const rows = recordsIn(read(fr));
      if (!rows.length) {
        if (spec.statement === 'update') return next();
        throw flowGap(fr, el.name, `${spec.label} of no record`);
      }
      if (hasRepeatedId(rows)) {
        if (spec.statement === 'delete' || fr.record || fr.onEvent) throw flowGap(fr, el.name, `${spec.label} of two records with one Id`);
        throw repeatedIdFault();
      }
      return { batch, request: rows, then: next() };
    },
  };
}

function hasRepeatedId(rows: ApexObject[]): boolean {
  const ids = rows.flatMap((row) => {
    const s = sobjectOf(row)!;
    const id = getField(s, findField(s.describe, 'Id')!);
    return id === null ? [] : [String((id as { v: unknown }).v)];
  });
  return new Set(ids).size < ids.length;
}
