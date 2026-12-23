// The query engine: the parent record a lookup field of a stored record reads (cases soql/008, metadata/027).

import type { FieldDescribe, NativeContext, SObjectDescribe } from '@napex/plugin-api';
import { reachesParent } from './email-template-folders.ts';
import { entityRecord, fieldRecord, isEntityLookup, isFieldLookup } from './entity-definition.ts';
import { mdtTarget } from './mdt-relationships.ts';
import { customMetadataRows } from './metadata.ts';
import { orgStore, type StoredRecord } from './org-store.ts';

export function parentOf(ctx: NativeContext, r: StoredRecord, lookup: FieldDescribe): { parent?: StoredRecord; describe?: SObjectDescribe } {
  const id = r.fields.get(lookup.name.toLowerCase())?.value;
  if (id?.t !== 'String') return {};
  // The parent of a metadata relationship is an EntityDefinition or FieldDefinition the org computes from the object (case metadata/027).
  if (isEntityLookup(lookup)) {
    const entity = entityRecord(ctx, id);
    return entity ? { parent: entity, describe: entity.describe } : {};
  }
  if (isFieldLookup(lookup)) {
    const field = fieldRecord(ctx, r.describe, (f) => r.fields.get(f.name.toLowerCase())?.value ?? null, id);
    return field ? { parent: field, describe: field.describe } : {};
  }
  const metadata = mdtTarget(lookup);
  if (metadata) {
    const type = ctx.sobject(metadata);
    const record = type && customMetadataRows(ctx, type).find((x) => x.id === id.v);
    return record ? { parent: record, describe: record.describe } : {};
  }
  const parent = orgStore(ctx).records.get(id.v);
  if (!parent || parent.deleted || !reachesParent(r, lookup, parent)) return {};
  return { parent, describe: parent.describe };
}
