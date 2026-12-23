// The errors lightning/ui*Api gives a component: a read's `body` is a list, a write's an object with `output` (docs/explanation/design/preview.md).
// The shape is that of failed saves and reads in public Jest test data. Which code, status and message the org gives for each failure is not recorded.

import type { CallError, Json } from '../live-org.ts';

export class UiError extends Error {
  readonly error: CallError;
  constructor(status: number, body: Json) {
    super(`UI API error ${status}`);
    this.error = { status, statusText: STATUS[status] ?? 'Error', ok: false, headers: {}, body };
  }
}

/** An error that answers a request whose save is nevertheless kept. */
export class SavedUiError extends UiError {}

const STATUS: { [status: number]: string } = { 400: 'Bad Request', 403: 'Forbidden', 404: 'Not Found' };

export const readError = (status: number, errorCode: string, message: string): UiError => new UiError(status, [{ errorCode, message }]);

export const notFound = (): UiError => readError(404, 'NOT_FOUND', 'The requested resource does not exist');

export interface SaveError {
  code: string;
  message: string;
  /** The fields the error is on; none for an error of the record. */
  fields: readonly string[];
}

export function writeError(verb: 'create' | 'update' | 'delete', errors: readonly SaveError[], labelOf: (field: string) => string): UiError {
  const page: Json[] = [];
  const fieldErrors: { [field: string]: Json[] } = {};
  for (const { code, message, fields } of errors) {
    const entry = (field: string | null): Json => ({
      // The one recorded error that names a constituent field is a missing required one.
      constituentField: code === 'REQUIRED_FIELD_MISSING' ? field : null,
      duplicateRecordError: null,
      errorCode: code,
      field,
      fieldLabel: field === null ? null : labelOf(field),
      message,
    });
    if (!fields.length) page.push(entry(null));
    for (const field of fields) (fieldErrors[field] ??= []).push(entry(field));
  }
  return new UiError(400, {
    message: `An error occurred while trying to ${verb} the record. Please try again.`,
    statusCode: 400,
    enhancedErrorType: 'RecordError',
    output: { errors: page, fieldErrors },
  });
}
