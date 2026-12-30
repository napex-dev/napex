// Flow runner: faults, what an element's failure becomes: the text a fault connector reads, the text the org reports when nothing handles it, and the exception an interview from Apex fails with.

import { ApexException, SHOWN_AROUND, findField, getField, located, sobjectOf, windowEnd, windowStart, type ApexObject } from '@napex/apex-model';
import type { Batch, Element, Entry, Fault, Frame } from './compiled.ts';
import { flowGap } from './gap.ts';

const UNHANDLED_FAULT = ' An unhandled fault has occurred in this flow  An unhandled fault has occurred while processing the flow.  Please contact your system administrator for more information.';

export const unhandledFault = (): ApexException => new ApexException('System.FlowException', UNHANDLED_FAULT);

export const isFault = (e: unknown): e is ApexException => e instanceof ApexException && !e.uncatchable;

const GUIDE = 'SOAP API Developer Guide';
const GUIDE_LINK = `<a href='https://developer.salesforce.com/docs/atlas.en-us.api.meta/api/sforce_api_calls_concepts_core_data_objects.htm#'>${GUIDE}</a>`;

const REPEATED_ID = 'Two or more items in this collection have the same ID value. Make sure each ID only appears once.';

export const repeatedIdFault = (): ApexException =>
  new ApexException('System.FlowException', `This error occurred when the flow tried to update records: ${REPEATED_ID}. You can look up ExceptionCode values in the ${GUIDE_LINK.replace('</a>', ' ')}.`);

interface FailedRow {
  index: number;
  code: string;
  message: string;
}

function failedRows(e: unknown): FailedRow[] | undefined {
  if (!(e instanceof ApexException) || e.type !== 'System.DmlException') return undefined;
  const rows = e.data as FailedRow[] | undefined;
  return rows?.length ? rows : undefined;
}

function rowFault(row: FailedRow, doing: Doing, entry: Entry<ApexObject[]>): Fault {
  const text = (guide: string) =>
    typeof doing === 'string'
      ? `This error occurred when the flow tried to ${doing}: ${row.code}: ${row.message}. You can look up ExceptionCode values in the ${guide}.`
      : `The flow tried to update these records: ${entry.request.map((r) => String(getField(sobjectOf(r)!, findField(sobjectOf(r)!.describe, 'Id')!)?.v ?? '')).join(', ')}. This error occurred: ${row.code}: ${row.message}. You can look up ExceptionCode values in the ${guide}.`;
  return { code: row.code, message: text(GUIDE_LINK), unhandled: text(GUIDE) };
}

export type Doing = string | typeof UPDATE;
export const UPDATE = { update: true } as const;

const digits = (count: number): string => String(Math.floor(Math.random() * 10 ** count));

const errorId = (inTest: boolean): string => (inTest ? '' : ` Error ID: ${digits(9)}-${digits(5)} (-${digits(9)})`);

export function apexFault(e: ApexException, inTest: boolean): Fault {
  const message = `An Apex error occurred: ${e.type}: ${e.message}\n`;
  return { code: 'APEX_FAILED', message, unhandled: message + errorId(inTest) };
}

export const refusedFault = (code: string, message: string, inTest: boolean): Fault => ({ code, message, unhandled: message + errorId(inTest) });

export const REFUSED_QUERY = 'REFUSED_QUERY';

const UNHANDLED_IN_SAVE = '<b>An unhandled fault has occurred in this flow</b><br>An unhandled fault has occurred while processing the flow.  Please contact your system administrator for more information.';

export interface RefusedQuery {
  doing: 'look up records' | 'update records';
  hasText: boolean;
  problem: string;
  written(): { text: string; at: number; ends: boolean };
}

export function queryFault(fr: Frame, element: string, refused: RefusedQuery): Fault {
  const gap = (where: string) => flowGap(fr, element, `the fault of a record filter (${refused.problem}) ${where}`);
  if (fr.onEvent) throw gap('in a platform event flow');
  const detailed = (guide: string): string => {
    if (!refused.hasText) throw gap('as a text');
    const { text, at, ends } = refused.written();
    if (!ends && at + SHOWN_AROUND > text.length) throw gap('at the end of a query');
    const start = windowStart(text, at);
    return `This error occurred when the flow tried to ${refused.doing}: ${located(text.slice(start, windowEnd(text, at)), at - start, at + 1, refused.problem)}. You can look up ExceptionCode values in the ${guide}.`;
  };
  return {
    code: REFUSED_QUERY,
    hidesCode: true,
    get message() {
      return detailed(GUIDE_LINK);
    },
    get unhandled() {
      if (!fr.record) return detailed(GUIDE_LINK.replace('</a>', ' '));
      if (!refused.hasText || refused.doing !== 'look up records') throw gap('in a record-triggered flow');
      return UNHANDLED_IN_SAVE + errorId(fr.host.runningTest());
    },
  };
}

export const recordFailure = (label: string, fault: Fault): { code: string; message: string } => ({
  code: fault.hidesCode ? 'CANNOT_EXECUTE_FLOW_TRIGGER' : fault.code,
  message: `We can't save this record because the “${label}” process failed. Give your Salesforce admin these details. ${fault.hidesCode ? '' : 'CANNOT_EXECUTE_FLOW_TRIGGER: '}${fault.unhandled}`,
});

export const refusal: Batch<Fault> = {
  perform(entries) {
    for (const entry of entries) entry.fault = entry.request;
  },
};

export const faultPath = (onFault: (() => Element | null) | undefined): { onFault?: Element | null } => (onFault ? { onFault: onFault() } : {});

export function faulting(entries: Entry<ApexObject[]>[], element: string, doing: Doing | undefined, work: (saving: Entry<ApexObject[]>[]) => void): void {
  let saving = entries;
  while (saving.length) {
    try {
      work(saving);
      return;
    } catch (e) {
      const failed = failedRows(e);
      if (!failed) throw e;
      if (doing === undefined) throw flowGap(entries[0]!.frame, element, `a failed save: ${failed[0]!.code}`);
      let from = 0;
      for (const entry of saving) {
        const row = failed.find((r) => r.index >= from && r.index < from + entry.request.length);
        if (row) entry.fault = rowFault(row, doing, entry);
        from += entry.request.length;
      }
      if (saving.every((entry) => !entry.fault)) for (const entry of saving) entry.fault = rowFault(failed[0]!, doing, entry);
      saving = saving.filter((entry) => !entry.fault);
    }
  }
}
