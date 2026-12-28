// The files of a single email: what a send refuses in each, and the names its activity lists (cases messaging/009-012).

import { NotImplementedError } from '@napex/apex-model';
import type { SaveHost } from '../save-host.ts';
import type { EmailError } from './email-error.ts';

export interface EmailFile {
  name: string | null;
  contentType: string | null;
  size: number | null;
}

const MAX_RECORDED_BYTES = 3_000_000;
const TOKEN = '[A-Za-z0-9.+-]+';
const ACCEPTED_TYPE = new RegExp(`^ ?${TOKEN}/${TOKEN}(; charset=utf-8)?$`);
const REFUSED_TYPE = [/^[\w .-]+$/, /^\/[\w.-]+$/, /^[\w.-]+\/$/, /^[\w.-]+\/[\w.-]+( [\w.-]+)+$/];

const refusal = (code: string, message: string, ...fields: string[]): EmailError => ({ code, message, fields: ['fileAttachments', ...fields], targetObjectId: null });

function refusalsOf(host: SaveHost, file: EmailFile | null): EmailError[] {
  if (file === null) return [refusal('REQUIRED_FIELD_MISSING', 'File attachment is null.')];
  const found = file.size ? [] : [refusal('REQUIRED_FIELD_MISSING', 'No body supplied for the file attachment.')];
  const type = file.contentType;
  if (!type || ACCEPTED_TYPE.test(type)) return found;
  if (!REFUSED_TYPE.some((r) => r.test(type))) throw new NotImplementedError(`sendEmail with the attachment content type ${type}`, host.loc);
  return [...found, refusal('INVALID_CONTENT_TYPE', `An invalid value (${type}) was specified for contentType.`, type)];
}

export function fileRefusals(host: SaveHost, files: readonly (EmailFile | null)[]): EmailError[] {
  const found = files.flatMap((f) => refusalsOf(host, f));
  if (files.reduce((sum, f) => sum + (f?.size ?? 0), 0) > MAX_RECORDED_BYTES) throw new NotImplementedError('sendEmail with attachments of more than 3,000,000 bytes', host.loc);
  return found;
}

export function activityFileNames(host: SaveHost, files: readonly (EmailFile | null)[]): string[] {
  const names = files.map((f) => {
    if (!f?.name) throw new NotImplementedError('the activity of a sent email with an attachment that has no file name', host.loc);
    return f.name;
  });
  if (names.some((n, i) => i > 0 && n < names[i - 1]!)) throw new NotImplementedError('the activity of a sent email with attachments not in file name order', host.loc);
  return names;
}
