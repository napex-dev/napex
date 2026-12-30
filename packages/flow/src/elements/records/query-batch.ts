// Flow runner: the queries of the interviews that wait at one Get Records or Update Records, asked together, with the fault of a query the org refuses (case dml/1211).

import type { ApexObject, Query } from '@napex/apex-model';
import type { Batch, Fault, Frame } from '../../running/compiled.ts';
import { isFault } from '../../running/fault.ts';
import { flowGap } from '../../running/gap.ts';

export type Asked = { query: Query } | { fault: Fault };

export interface Found {
  frame: Frame;
  query: Query;
  rows: ApexObject[];
}

function rowsOf(first: Frame, element: string, queries: Query[], hasFaultPath: boolean): ApexObject[][] {
  try {
    return first.host.queryMany(queries);
  } catch (e) {
    if (hasFaultPath && isFault(e)) throw flowGap(first, element, `a fault path for a query that fails: ${e.message}`);
    throw e;
  }
}

export function queryBatch(element: string, take: (found: Found[]) => void, hasFaultPath = false): Batch<Asked> {
  return {
    perform(entries) {
      const first = entries[0]!.frame;
      const asked: { frame: Frame; query: Query }[] = [];
      for (const entry of entries) {
        if ('query' in entry.request) asked.push({ frame: entry.frame, query: entry.request.query });
        else if (entries.length > 1) throw flowGap(first, element, 'a record filter that faults for one of several records');
        else entry.fault = entry.request.fault;
      }
      if (!asked.length) return;
      const rows = rowsOf(first, element, asked.map((a) => a.query), hasFaultPath);
      take(asked.map((a, i) => ({ ...a, rows: rows[i]! })));
    },
  };
}
