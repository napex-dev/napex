// The errors lightning/ui*Api gives a component: a read's body is a list, a write's an object with output.
import type { CallError, Json } from './shapes.ts';

export class UiError extends Error {
  readonly error: CallError;
  constructor(status: number, body: Json) {
    super(`UI API error ${status}`);
    this.error = { status, statusText: STATUS[status] ?? 'Error', ok: false, headers: {}, body };
  }
}

export class SavedUiError extends UiError {}

const STATUS: { [status: number]: string } = { 400: 'Bad Request', 403: 'Forbidden', 404: 'Not Found' };

export const readError = (status: number, errorCode: string, message: string): UiError => new UiError(status, [{ errorCode, message }]);

export const notFound = (): UiError => readError(404, 'NOT_FOUND', 'The requested resource does not exist');

export const noAccess = (): UiError => readError(403, 'INSUFFICIENT_ACCESS', "You don't have access to this record. Ask your administrator for help or to request access.");

export const unreadableBody = (message: string): UiError => readError(400, 'POST_BODY_PARSE_ERROR', message);

export interface SaveError {
  code: string;
  message: string;
  fields: readonly string[];
}

export function writeError(errors: readonly SaveError[], labelOf: (field: string) => string): UiError {
  const page: Json[] = [];
  const fieldErrors: { [field: string]: Json[] } = {};
  for (const { code, message, fields } of errors) {
    const entry = (field: string | null): Json => ({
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
  return new UiError(errors.some((e) => e.code === 'INSUFFICIENT_ACCESS_OR_READONLY') ? 403 : 400, {
    message: 'An error occurred while trying to update the record. Please try again.',
    enhancedErrorType: 'RecordError',
    output: { errors: page, fieldErrors },
  });
}
