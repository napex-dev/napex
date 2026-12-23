// Flow runner: faults, what an element's failure becomes: the text a fault connector reads, the text the org reports when nothing handles it, and the exception an interview from Apex fails with.

import { ApexException, findField, getField, sobjectOf, type ApexObject } from '@napex/plugin-api';
import type { Element, Entry } from './compiled.ts';
import { flowGap } from './gap.ts';

/** What the org tells Apex when an interview fails with no fault path: the cause stays in the org's logs (cases core/039, core/040): the recorded message starts with a space. */
export const UNHANDLED_FAULT = ' An unhandled fault has occurred in this flow  An unhandled fault has occurred while processing the flow.  Please contact your system administrator for more information.';

/** The exception that fails an interview. */
export const unhandledFault = (): ApexException => new ApexException('System.FlowException', UNHANDLED_FAULT);

/** Whether an Apex exception thrown inside an element is a fault of the flow: one no catch clause could catch (a limit, an assertion) ends the run instead. */
export const isFault = (e: unknown): e is ApexException => e instanceof ApexException && !e.uncatchable;

/** An element's failure, with the texts the org gives it (cases dml/180-183). */
export interface Fault {
  /** The status code of the save that fails when nothing handles the fault: the failed save's own, or `APEX_FAILED` for an Apex action. */
  code: string;
  /** `$Flow.FaultMessage`, for a fault connector. */
  message: string;
  /** The cause as the org reports it when nothing handles the fault: the message with its link taken out, and an error number after an Apex error. */
  unhandled: string;
}

const GUIDE = 'SOAP API Developer Guide';
const GUIDE_LINK = `<a href='https://developer.salesforce.com/docs/atlas.en-us.api.meta/api/sforce_api_calls_concepts_core_data_objects.htm#'>${GUIDE}</a>`;

/** A row of a DML statement that failed: its place in the statement's rows, with its status code and message. */
interface FailedRow {
  index: number;
  code: string;
  message: string;
}

/** The rows a DmlException failed; undefined for any other error. */
function failedRows(e: unknown): FailedRow[] | undefined {
  if (!(e instanceof ApexException) || e.type !== 'System.DmlException') return undefined;
  const rows = e.data as FailedRow[] | undefined;
  return rows?.length ? rows : undefined;
}

/** The fault of a failed row of a DML statement the element made (cases dml/180, 182): its status code and message. `doing` is what the flow tried: `create records`. */
function rowFault(row: FailedRow, doing: Doing, entry: Entry<ApexObject[]>): Fault {
  // Update Records names the records it tried to update (case dml/307).
  const text = (guide: string) =>
    typeof doing === 'string'
      ? `This error occurred when the flow tried to ${doing}: ${row.code}: ${row.message}. You can look up ExceptionCode values in the ${guide}.`
      : `The flow tried to update these records: ${entry.request.map((r) => String(getField(sobjectOf(r)!, findField(sobjectOf(r)!.describe, 'Id')!)?.v ?? '')).join(', ')}. This error occurred: ${row.code}: ${row.message}. You can look up ExceptionCode values in the ${guide}.`;
  return { code: row.code, message: text(GUIDE_LINK), unhandled: text(GUIDE) };
}

/** What the flow tried when a save failed: a phrase (`create records`), or `UPDATE` for Update Records, whose text names the records. */
export type Doing = string | typeof UPDATE;
/** Update Records: its fault text names the records (case dml/307), and the text of an unhandled one is unrecorded. */
export const UPDATE = { update: true } as const;

/** The fault of an exception an Apex action's method threw (cases dml/180, 182). The org numbers the error it reports: the number is made up. */
export function apexFault(e: ApexException): Fault {
  const message = `An Apex error occurred: ${e.type}: ${e.message}\n`;
  return { code: 'APEX_FAILED', message, unhandled: `${message} Error ID: 1-1 (1)` };
}

/** The failure of a record-triggered flow's save as the org words it for the row: the flow's label, the platform's wrapper and the fault (case dml/180). */
export const recordFailure = (label: string, fault: Fault): { code: string; message: string } => ({
  code: fault.code,
  message: `We can't save this record because the “${label}” process failed. Give your Salesforce admin these details. CANNOT_EXECUTE_FLOW_TRIGGER: ${fault.unhandled}`,
});

/** The fault connector of an element as the Wait it returns carries it: nothing for an element without one. */
export const faultPath = (onFault: (() => Element | null) | undefined): { onFault?: Element | null } => (onFault ? { onFault: onFault() } : {});

/**
 * Runs the DML of a batch element for its interviews: `work` saves the rows of the interviews it is given as one statement. An interview
 * whose rows failed has the element's fault (that row's own code and message); the interviews whose rows did not fail are saved by a
 * statement of their own, and go on (cases dml/234, 235). Other errors pass through. `doing` is what the flow tried (`create records`);
 * a verb whose failure text is not recorded passes undefined and raises a gap.
 */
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
      // A failure no interview owns (a row the statement added) faults them all, as the first failed row says.
      if (saving.every((entry) => !entry.fault)) for (const entry of saving) entry.fault = rowFault(failed[0]!, doing, entry);
      saving = saving.filter((entry) => !entry.fault);
    }
  }
}
