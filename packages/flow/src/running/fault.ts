// Flow runner: faults, what an element's failure becomes: the text a fault connector reads, the text the org reports when nothing handles it, and the exception an interview from Apex fails with.

import { ApexException, SHOWN_AROUND, findField, getField, located, sobjectOf, windowEnd, windowStart, type ApexObject } from '@napex/apex-model';
import type { Batch, Element, Entry, Fault, Frame } from './compiled.ts';
import { flowGap } from './gap.ts';
import type { FailedRow, Statement } from './host.ts';

const UNHANDLED_FAULT = ' An unhandled fault has occurred in this flow  An unhandled fault has occurred while processing the flow.  Please contact your system administrator for more information.';

export const unhandledFault = (): ApexException => new ApexException('System.FlowException', UNHANDLED_FAULT);

export const isFault = (e: unknown): e is ApexException => e instanceof ApexException && !e.uncatchable;

const GUIDE = 'SOAP API Developer Guide';
const GUIDE_LINK = `<a href='https://developer.salesforce.com/docs/atlas.en-us.api.meta/api/sforce_api_calls_concepts_core_data_objects.htm#'>${GUIDE}</a>`;

const REPEATED_ID = 'Two or more items in this collection have the same ID value. Make sure each ID only appears once.';

const VERB: Record<Statement, string> = { insert: 'create', update: 'update', delete: 'delete' };

const LOOKUP = 'You can look up ExceptionCode values in the';

const triedTo = (statement: Statement, problem: string, guide: string): string => `This error occurred when the flow tried to ${VERB[statement]} records: ${problem}. ${LOOKUP} ${guide}.`;

const BROKEN_LINK = GUIDE_LINK.replace('</a>', ' ');

const NO_ID = 'If you use a record variable to update or delete records, the ID value in the variable must be populated.';

const beforeSaving = (statement: Statement, problem: string, message: string): Fault => ({ code: '', message, unhandled: triedTo(statement, problem, BROKEN_LINK) });

export const missingIdFault = (statement: Statement): Fault => beforeSaving(statement, NO_ID, NO_ID);

const NO_RECORDS = 'No records in Salesforce match your delete criteria.';

export const noRecordsFault = (): Fault => ({ code: 'NO_RECORDS_TO_DELETE', message: NO_RECORDS, unhandled: NO_RECORDS, hidesCode: true });

export const repeatedIdFault = (): Fault => beforeSaving('update', REPEATED_ID, REPEATED_ID);

function idOf(statement: Statement, code: string, row: ApexObject): string {
  if (statement === 'update' && code === 'ENTITY_IS_DELETED') return 'null';
  const s = sobjectOf(row)!;
  return String(getField(s, findField(s.describe, 'Id')!)?.v);
}

function rowFault(statement: Statement, { code, message }: FailedRow, row: ApexObject): Fault {
  const problem = `${code}: ${message}`;
  const caught = statement === 'insert' ? triedTo(statement, problem, GUIDE_LINK) : `The flow tried to ${VERB[statement]} these records: ${idOf(statement, code, row)}. This error occurred: ${problem}. ${LOOKUP} ${GUIDE_LINK}.`;
  return { code, message: caught, unhandled: triedTo(statement, problem, GUIDE) };
}

const joined = (faults: Fault[]): Fault => ({ code: faults[0]!.code, message: faults.map((f) => f.message).join('---'), unhandled: faults.map((f) => f.unhandled).join('---') });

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

export function faultRows(entries: Entry<ApexObject[]>[], statement: Statement, saved: readonly number[][], failed: readonly FailedRow[]): void {
  const refused = new Map(failed.map((row) => [row.index, row]));
  entries.forEach((entry, i) => {
    const own = entry.request.flatMap((record, row) => {
      const refusal = refused.get(saved[i]![row]!);
      return refusal ? [rowFault(statement, refusal, record)] : [];
    });
    if (own.length) entry.fault = joined(own);
  });
}
