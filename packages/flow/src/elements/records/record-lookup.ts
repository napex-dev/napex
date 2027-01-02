// Flow runner: the Get Records element, which queries the object with its filters and stores the first record or the collection (cases dml/170, 171, 1211).

import { childText, childrenNamed, hasChild, type FlowElement, type XmlNode } from '@napex/schema';
import { feature, safeToShow, ref, type Query, type Value } from '@napex/apex-model';
import type { Batch, Build, Element, Frame } from '../../running/compiled.ts';
import { flowGap, gapElement } from '../../running/gap.ts';
import { faultPath, queryFault } from '../../running/fault.ts';
import { queryBatch, type Asked } from './query-batch.ts';
import { compileFoundFields } from './found-fields.ts';
import { compileFilters, conditionOf, filterLogicOf, refusedQuery, type Filter } from './record-filter.ts';
import { kindOfElement, resourceNamed } from '../../resources/flow-reference.ts';
import { slotHolding } from '../../resources/resource-slot.ts';
import { joinOf, type Join } from '../../resources/conditions.ts';

type SelectRule = { kind: 'all' } | { kind: 'id' } | { kind: 'assigned'; fields: string[] } | { kind: 'queried'; fields: string[] };

interface Sort {
  field: string;
  order: string | undefined;
}

const NAMES = new Set(['name', 'label', 'targetReference']);

const readsOutput = (node: XmlNode, element: string): boolean => (!NAMES.has(node.name) && new RegExp(`\\b${element}\\b`, 'i').test(node.text)) || node.children.some((c) => readsOutput(c, element));

function tailOf(sort: Sort | undefined, first: boolean, gap: (what: string) => Error): { text: string; ends: boolean } {
  if (first && !sort) return { text: 'LIMIT 1', ends: true };
  if (!first && sort?.order === 'Asc') return { text: `ORDER BY ${sort.field} ASC`, ends: false };
  throw gap(sort ? 'with this sort' : 'without a sort');
}

function requestOf(fr: Frame, element: string, object: string, filters: Filter[], join: Join, sort: Sort | undefined, first: boolean, rule: SelectRule): Asked {
  const describe = fr.host.sobject(object);
  if (!describe) throw flowGap(fr, element, `Get Records of ${object}`);
  const condition = conditionOf(fr, element, describe, filters, join);
  if ('refusal' in condition) {
    const gap = (what: string) => flowGap(fr, element, `the fault of a record filter ${what}`);
    const selected = () => {
      if (rule.kind === 'id' || rule.kind === 'assigned' || (rule.kind === 'all' && readsOutput(fr.flow.def.node, element))) throw gap('in a query whose fields nobody recorded');
      const fields = rule.kind === 'queried' ? rule.fields.filter((f) => f !== 'Id') : [];
      if (sort && !fields.includes(sort.field)) throw gap('sorted by a field it does not store');
      return fields;
    };
    return { fault: queryFault(fr, element, refusedQuery(fr, element, condition.refusal, { doing: 'look up records', object: describe.name, selected, tail: () => tailOf(sort, first, gap) })) };
  }
  const named = rule.kind === 'queried' || rule.kind === 'assigned';
  const wanted = new Set(named ? rule.fields.map((f) => f.toLowerCase()) : []);
  for (const f of wanted) {
    if (f.includes('.')) throw flowGap(fr, element, `Get Records with a relationship field in queriedFields (${f})`);
    if (!describe.fields.some((d) => d.name.toLowerCase() === f)) throw flowGap(fr, element, `Get Records with queriedFields naming ${f}, a field ${object} does not have`);
  }
  const fields = describe.fields.filter((f) => {
    if (named) return f.name === 'Id' || wanted.has(f.name.toLowerCase());
    if (rule.kind === 'id') return f.name === 'Id';
    return !f.hidden && f.type !== 'address' && f.type !== 'location';
  });
  const query: Query = {
    from: describe.name,
    select: fields.map((f) => ({ kind: 'field', path: [f.name] })),
    ...(condition.where && { where: condition.where }),
    orderBy: sort ? [{ path: [sort.field], desc: sort.order === 'Desc', nullsLast: false }] : [],
    ...(first && { limit: 1 }),
  };
  return { query, ...(condition.doubt && { doubt: condition.doubt }) };
}

export function compileRecordLookup(b: Build, el: FlowElement): Element {
  const object = childText(el.node, 'object') ?? '';
  const logic = filterLogicOf(el);
  const filters = compileFilters(b, el);
  const join = joinOf(logic, filters.length);
  const found = compileFoundFields(b, el);
  const unbuilt = join ? undefined : feature`filter logic ${logic}`;
  const sortField = childText(el.node, 'sortField');
  const sort = sortField ? { field: sortField, order: childText(el.node, 'sortOrder') } : undefined;
  const firstOnly = childText(el.node, 'getFirstRecordOnly');
  const first = firstOnly === 'true' || !!found;
  const output = childText(el.node, 'outputReference');
  const assignNull = childText(el.node, 'assignNullValuesIfNoRecordsFound') === 'true';
  const slot = slotHolding(b, output ? resourceNamed(b.def, output) : { kind: kindOfElement(el), element: el });
  const queried = childrenNamed(el.node, 'queriedFields').map((n) => n.text ?? '');
  const rule: SelectRule = found ? { kind: 'assigned', fields: found.fields } : queried.length ? { kind: 'queried', fields: queried } : output !== undefined ? { kind: 'id' } : { kind: 'all' };
  const next = b.link(el.node);
  const onFault = hasChild(el.node, 'faultConnector') ? b.link(el.node, 'faultConnector') : undefined;
  const beside = found && (firstOnly === 'false' ? feature`hands fields of every record` : ['queriedFields', 'outputReference', 'storeOutputAutomatically'].filter((tag) => childText(el.node, tag) !== undefined && childText(el.node, tag) !== 'false').map((tag) => feature`has outputAssignments and ${safeToShow(tag)}`)[0]);
  const batch: Batch<Asked> = queryBatch(el.name, (answered) => {
    for (const { frame, query, rows } of answered) {
      if (found) {
        if (rows.length || assignNull) found.hand(frame, rows[0]);
        continue;
      }
      if (!rows.length && output) {
        if (assignNull) frame.slots[slot!] = null;
        continue;
      }
      const value: Value = first ? (rows[0] ? ref(rows[0]) : null) : frame.host.listOf(query.from, rows);
      frame.slots[slot!] = value;
    }
  }, !!onFault);
  if (unbuilt) return gapElement(b, el.name, feature`Get Records with ${unbuilt}`);
  const refused = beside || found?.unbuilt;
  if (refused) return gapElement(b, el.name, feature`Get Records that ${refused}`);
  if (!found && slot === undefined) return gapElement(b, el.name, feature`Get Records without an output variable`);
  return {
    name: el.name,
    run(fr) {
      if (found) {
        const describe = fr.host.sobject(object);
        if (describe) found.check(fr, describe);
      }
      return { batch, request: requestOf(fr, el.name, object, filters, join!, sort, first, rule), then: next(), ...faultPath(onFault) };
    },
  };
}
