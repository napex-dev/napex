// The body of the error a component gets from an @AuraEnabled method that threw (docs/explanation/design/preview.md). None of it is recorded: the shapes are those public LWC code reads.

import { ApexException, NotImplementedError, type NativeContext } from '@napex/plugin-api';
import type { AuraJson } from './aura-values.ts';
import { exceptionDetails } from './exceptions.ts';
import type { DmlRow } from './order-of-execution/index.ts';

/** What the message of an exception nothing gave one is (cases exceptions/008, 028). */
const SCRIPT_THROWN = 'Script-thrown exception';

/**
 * `error.body` for an uncaught exception:
 * an AuraHandledException gives `message`, a DmlException with failed rows `pageErrors` and `fieldErrors`,
 * anything else `exceptionType`, `isUserDefinedException`, `message` and `stackTrace`.
 */
export function auraErrorBody(ctx: NativeContext, err: ApexException, stackTrace: () => string): AuraJson {
  const details = err.object ? exceptionDetails(err.object) : undefined;
  if (err.type === 'System.AuraHandledException' && details) return { message: handledMessage(ctx, details.given, details.message) };
  if (err.type === 'System.DmlException') {
    const rows = details ? details.rows : ((err.data as DmlRow[] | undefined) ?? []);
    if (rows.length) return dmlBody(ctx, rows);
  }
  // Only an object of a user class has user fields.
  const userDefined = !!err.object && ctx.userFields(err.object) !== null;
  return { exceptionType: err.type, isUserDefinedException: userDefined, message: details ? details.message : err.message, stackTrace: stackTrace() };
}

/** The constructor's text reaches the component, though getMessage() does not give it in Apex until setMessage. */
function handledMessage(ctx: NativeContext, given: string | null, message: string | null): string {
  const set = message !== SCRIPT_THROWN ? message : null;
  if (given && set !== null && set !== given) throw new NotImplementedError('which message a component gets of an AuraHandledException made with one text and given another by setMessage', ctx.loc);
  if (!given && set !== null) throw new NotImplementedError('the message a component gets of an AuraHandledException made without one and given one by setMessage', ctx.loc);
  return given || SCRIPT_THROWN;
}

function dmlBody(ctx: NativeContext, rows: DmlRow[]): AuraJson {
  const [row, ...more] = rows;
  if (more.length) throw new NotImplementedError('the error a component gets of a DmlException with several failed rows', ctx.loc);
  if (row!.code === 'DUPLICATES_DETECTED') throw new NotImplementedError('the error a component gets of a DmlException from a duplicate rule', ctx.loc);
  const entry = { statusCode: row!.code, message: row!.message };
  return {
    pageErrors: row!.fields.length ? [] : [entry],
    fieldErrors: Object.fromEntries(row!.fields.map((f) => [f, [entry]])),
  };
}
