// Flow runner: what the DML elements share: the batch that saves the rows of every interview waiting at the element in one statement, and Update and Delete Records of a variable's records.

import { childText, hasChild, type FlowElement } from '@napex/schema';
import { feature, platformName, referenceName, ApexException, recordId, repeatsAnId, valuesOf, type ApexObject } from '@napex/apex-model';
import type { Statement } from './host.ts';
import { itemsOf, recordsIn } from '../resources/collections.ts';
import type { Batch, Build, Element, Entry } from './compiled.ts';
import { faultPath, faultRows, missingIdFault, noRecordsFault, refusal, repeatedIdFault } from './fault.ts';
import { flowGap, gapElement } from './gap.ts';
import { automaticOutput } from '../resources/automatic-output.ts';
import { compileRead } from '../resources/references.ts';

function eachOnce(statement: Statement, entries: Entry<ApexObject[]>[]): { rows: ApexObject[]; saved: number[][] } {
  const rows: ApexObject[] = [];
  const written = new Map<string, number>();
  const at = (row: ApexObject) => {
    if (statement === 'insert') return rows.push(row) - 1;
    const values = valuesOf(row);
    const held = written.get(values) ?? rows.push(row) - 1;
    written.set(values, held);
    return held;
  };
  return { saved: entries.map((entry) => entry.request.map(at)), rows };
}

export function dmlBatch(statement: Statement, settled?: (entries: Entry<ApexObject[]>[]) => void): Batch<ApexObject[]> {
  return {
    perform(entries) {
      const empty = entries.filter((entry) => !entry.request.length).length;
      if (statement === 'delete' && empty) {
        for (const entry of entries) entry.fault = noRecordsFault();
        return;
      }
      const { rows, saved } = eachOnce(statement, entries);
      const { host } = entries[0]!.frame;
      if (statement === 'insert' && empty) rows.length ? host.countDmlRows(empty) : host.countDml(empty);
      if (rows.length) faultRows(entries, statement, saved, host.save(statement, rows));
      settled?.(entries);
    },
  };
}

export function compileVariableDml(b: Build, el: FlowElement, spec: { statement: 'update' | 'delete'; label: string; unbuilt: string[] }): Element {
  const input = childText(el.node, 'inputReference');
  const tag = spec.unbuilt.find((name) => hasChild(el.node, name));
  const unbuilt = (tag === undefined ? undefined : platformName(tag)) ?? (/^\$record/i.test(input ?? '$record') ? feature`inputReference ${input === undefined ? platformName('none') : referenceName(input)}` : undefined) ?? (automaticOutput(b, input!) ? feature`inputReference ${input!}, an output stored under an element's name` : undefined);
  const read = input && !unbuilt ? compileRead(b, el.name, input) : undefined;
  const next = b.link(el.node);
  const onFault = hasChild(el.node, 'faultConnector') ? b.link(el.node, 'faultConnector') : undefined;
  const batch = dmlBatch(spec.statement);
  if (!read) return gapElement(b, el.name, feature`${platformName(spec.label)} with ${unbuilt ?? platformName('no inputReference')}`);
  return {
    name: el.name,
    run(fr) {
      const given = read(fr);
      const rows = recordsIn(given);
      if (!rows.length) {
        if (spec.statement === 'update') return next();
        if (fr.onEvent || itemsOf(given).length) throw flowGap(fr, el.name, `${spec.label} of no record`);
      }
      if (rows.some((row) => recordId(row) === null)) {
        if (fr.record || fr.onEvent) throw flowGap(fr, el.name, `${spec.label} of a record without an Id`);
        const fault = missingIdFault(spec.statement);
        if (!onFault) throw new ApexException('System.FlowException', fault.unhandled);
        return { batch: refusal, request: fault, then: next(), ...faultPath(onFault) };
      }
      if (repeatsAnId(rows)) {
        if (spec.statement === 'delete' || fr.record || fr.onEvent) throw flowGap(fr, el.name, `${spec.label} of two records with one Id`);
        const fault = repeatedIdFault();
        if (!onFault) throw new ApexException('System.FlowException', fault.unhandled);
        return { batch: refusal, request: fault, then: next(), ...faultPath(onFault) };
      }
      return { batch, request: rows, then: next(), ...faultPath(onFault) };
    },
  };
}
