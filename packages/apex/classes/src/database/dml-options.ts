// The Database.DmlOptions a caller passes, read into the SaveOptions of the call (cases dml/149, 267): DuplicateRuleHeader.allowSave and allowFieldTruncation.

import type { ApexObject, Value } from '@napex/apex-model';
import type { SaveOptions } from '@napex/org/saving';

export function dmlOptionsOf(options: Value | undefined): SaveOptions {
  const fields = options?.t === 'Ref' ? (options.v as ApexObject).fields : undefined;
  const header = fields?.get('duplicateRuleHeader');
  const allowSave = header?.t === 'Ref' ? (header.v as ApexObject).fields.get('allowSave') : undefined;
  const truncation = fields?.get('allowFieldTruncation');
  return { allowSave: allowSave?.t === 'Boolean' && allowSave.v, allowFieldTruncation: truncation?.t === 'Boolean' && truncation.v };
}
