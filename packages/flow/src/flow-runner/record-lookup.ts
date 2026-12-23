// Flow runner: the Get Records element, which queries the object with its filters and stores the first record or the collection (cases dml/170, 171).

import { childText, childrenNamed, hasChild, type FlowElement } from '@napex/mirror';
import { ref, type Query, type Value } from '@napex/plugin-api';
import { listOfRecords } from './collections.ts';
import type { Build } from './compile.ts';
import type { Batch, Element, Frame } from './compiled.ts';
import { flowGap } from './gap.ts';
import { compileFilters, conditionOf, filterLogicOf, joinOf, type Filter, type Join } from './record-filter.ts';
import { slotNamed } from './references.ts';

/** Which fields a Get Records selects: every field, the Id only, or the Id plus the queried fields (case dml/240). */
type SelectRule = { kind: 'all' } | { kind: 'id' } | { kind: 'queried'; fields: string[] };

/** The query of one interview: the object, the fields a record of it holds (by the rule), the filters with the values read now, the order and the limit. */
function queryOf(fr: Frame, element: string, object: string, filters: Filter[], join: Join, sort: { field: string; desc: boolean } | undefined, first: boolean, rule: SelectRule): Query {
  const describe = fr.ctx.sobject(object);
  if (!describe) throw flowGap(fr, element, `Get Records of ${object}`);
  const where = conditionOf(fr, element, filters, join);
  const wanted = new Set(rule.kind === 'queried' ? rule.fields.map((f) => f.toLowerCase()) : []);
  for (const f of wanted) {
    if (f.includes('.')) throw flowGap(fr, element, `Get Records with a relationship field in queriedFields (${f})`);
    if (!describe.fields.some((d) => d.name.toLowerCase() === f)) throw flowGap(fr, element, `Get Records with queriedFields naming ${f}, a field ${object} does not have`);
  }
  const fields = describe.fields.filter((f) => {
    if (rule.kind === 'queried') return f.name === 'Id' || wanted.has(f.name.toLowerCase());
    // A record stored into a variable the flow named, with no queriedFields, holds its Id only: reading another field faults in the org (case dml/232, 233).
    if (rule.kind === 'id') return f.name === 'Id';
    return !f.hidden && f.type !== 'address' && f.type !== 'location';
  });
  return {
    from: describe.name,
    select: fields.map((f) => ({ kind: 'field', path: [f.name] })),
    ...(where && { where }),
    orderBy: sort ? [{ path: [sort.field], desc: sort.desc, nullsLast: false }] : [],
    ...(first && { limit: 1 }),
  };
}

/**
 * Filters joined by `and`, `or` or a custom logic (case dml/260), one sort field (nulls first, as SOQL does, case dml/233), the first record or all of them. The output goes to the
 * variable named by `outputReference` or, with `storeOutputAutomatically`, to the variable named like the element. The interviews of
 * one save that reach it together are counted as one query (cases dml/200, 201); each still gets the rows of its own filters.
 */
export function compileRecordLookup(b: Build, el: FlowElement): Element {
  const object = childText(el.node, 'object') ?? '';
  const logic = filterLogicOf(el);
  const filters = compileFilters(b, el);
  const join = joinOf(logic, filters.length);
  const unbuilt = ['outputAssignments', 'faultConnector'].find((tag) => hasChild(el.node, tag)) ?? (join ? undefined : `filter logic ${logic}`);
  const sortField = childText(el.node, 'sortField');
  const sort = sortField ? { field: sortField, desc: childText(el.node, 'sortOrder') === 'Desc' } : undefined;
  const first = childText(el.node, 'getFirstRecordOnly') === 'true';
  const output = childText(el.node, 'outputReference');
  const assignNull = childText(el.node, 'assignNullValuesIfNoRecordsFound') === 'true';
  const slot = output ? slotNamed(b, output.toLowerCase()) : childText(el.node, 'storeOutputAutomatically') === 'true' ? b.slotOf(el.name) : undefined;
  const queried = childrenNamed(el.node, 'queriedFields').map((n) => n.text ?? '');
  const rule: SelectRule = queried.length ? { kind: 'queried', fields: queried } : output !== undefined ? { kind: 'id' } : { kind: 'all' };
  const next = b.link(el.node);
  const batch: Batch<Query> = {
    perform(entries) {
      const { ctx, services } = entries[0]!.frame;
      const found = services!.queryMany(ctx, entries.map((e) => e.request));
      entries.forEach(({ frame, request }, i) => {
        const rows = found[i]!;
        if (!rows.length && output) {
          // Found nothing, into a variable the flow named: it keeps what it held unless assignNullValuesIfNoRecordsFound is true, for one record (case dml/232) and for many (case dml/365).
          if (assignNull) frame.slots[slot!] = null;
          return;
        }
        const value: Value = first ? (rows[0] ? ref(rows[0]) : null) : listOfRecords(frame.ctx, request.from, rows);
        frame.slots[slot!] = value;
      });
    },
  };
  return {
    name: el.name,
    run(fr) {
      if (unbuilt) throw flowGap(fr, el.name, `Get Records with ${unbuilt}`);
      if (slot === undefined) throw flowGap(fr, el.name, 'Get Records without an output variable');
      if (!fr.services) throw flowGap(fr, el.name, 'Get Records in a flow that runs without the save');
      return { batch, request: queryOf(fr, el.name, object, filters, join!, sort, first, rule), then: next() };
    },
  };
}
