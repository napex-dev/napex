// Flow runner: the Get Records element, which queries the object with its filters and stores the first record or the collection (cases dml/170, 171).

import { childText, childrenNamed, hasChild, type FlowElement } from '@napex/schema';
import { ref, type Query, type Value } from '@napex/apex-model';
import type { Batch, Build, Element, Frame } from '../../running/compiled.ts';
import { flowGap } from '../../running/gap.ts';
import { compileFilters, conditionOf, filterLogicOf, type Filter } from './record-filter.ts';
import { joinOf, type Join } from '../../resources/conditions.ts';

type SelectRule = { kind: 'all' } | { kind: 'id' } | { kind: 'queried'; fields: string[] };

function queryOf(fr: Frame, element: string, object: string, filters: Filter[], join: Join, sort: { field: string; desc: boolean } | undefined, first: boolean, rule: SelectRule): Query {
  const describe = fr.host.sobject(object);
  if (!describe) throw flowGap(fr, element, `Get Records of ${object}`);
  const where = conditionOf(fr, element, describe, filters, join);
  const wanted = new Set(rule.kind === 'queried' ? rule.fields.map((f) => f.toLowerCase()) : []);
  for (const f of wanted) {
    if (f.includes('.')) throw flowGap(fr, element, `Get Records with a relationship field in queriedFields (${f})`);
    if (!describe.fields.some((d) => d.name.toLowerCase() === f)) throw flowGap(fr, element, `Get Records with queriedFields naming ${f}, a field ${object} does not have`);
  }
  const fields = describe.fields.filter((f) => {
    if (rule.kind === 'queried') return f.name === 'Id' || wanted.has(f.name.toLowerCase());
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
  const slot = output ? b.slotNamed(output) : childText(el.node, 'storeOutputAutomatically') === 'true' ? b.slotOf(el.name) : undefined;
  const queried = childrenNamed(el.node, 'queriedFields').map((n) => n.text ?? '');
  const rule: SelectRule = queried.length ? { kind: 'queried', fields: queried } : output !== undefined ? { kind: 'id' } : { kind: 'all' };
  const next = b.link(el.node);
  const batch: Batch<Query> = {
    perform(entries) {
      const found = entries[0]!.frame.host.queryMany(entries.map((e) => e.request));
      entries.forEach(({ frame, request }, i) => {
        const rows = found[i]!;
        if (!rows.length && output) {
          if (assignNull) frame.slots[slot!] = null;
          return;
        }
        const value: Value = first ? (rows[0] ? ref(rows[0]) : null) : frame.host.listOf(request.from, rows);
        frame.slots[slot!] = value;
      });
    },
  };
  return {
    name: el.name,
    run(fr) {
      if (unbuilt) throw flowGap(fr, el.name, `Get Records with ${unbuilt}`);
      if (slot === undefined) throw flowGap(fr, el.name, 'Get Records without an output variable');
      return { batch, request: queryOf(fr, el.name, object, filters, join!, sort, first, rule), then: next() };
    },
  };
}
