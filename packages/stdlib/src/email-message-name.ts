// EmailMessage.Name, the name field of the object: a query reads the Subject in it, and "[No subject]" where there is none (case dml/312).

import type { FieldDescribe, Value } from '@napex/plugin-api';
import type { StoredRecord } from './org-store.ts';

/** The Name of an EmailMessage as a query reads it; undefined for any other field. */
export function derivedEmailMessageName(r: StoredRecord, f: FieldDescribe): Value | undefined {
  if (r.describe.name !== 'EmailMessage' || f.name !== 'Name') return undefined;
  const subject = r.fields.get('subject')?.value ?? null;
  return subject?.t === 'String' && subject.v !== '' ? subject : { t: 'String', v: '[No subject]' };
}
