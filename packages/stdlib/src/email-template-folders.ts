// Where an email template lives: a user's personal folder (EmailTemplate.FolderName and the Folder relationship; case messaging/100).

import type { FieldDescribe, Value } from '@napex/plugin-api';
import type { StoredRecord } from './org-store.ts';

/** The folder the org names a template kept in a user's own folder: FolderId holds the user's Id. */
const PERSONAL_FOLDER = 'My Personal Email Templates';

const isUserId = (id: Value): boolean => id?.t === 'String' && id.v.startsWith('005');

/** FolderName of a template saved without one: the personal folder when FolderId is a user. Null otherwise (not recorded). */
export function derivedFolderName(r: StoredRecord, f: FieldDescribe): Value | undefined {
  if (r.describe.name !== 'EmailTemplate' || f.name !== 'FolderName') return undefined;
  const folder = r.fields.get('folderid')?.value ?? null;
  return isUserId(folder) ? { t: 'String', v: PERSONAL_FOLDER } : undefined;
}

/**
 * Whether a lookup reaches its parent in a query. EmailTemplate.Folder reads only Folder records: a template in a
 * user's folder has a null Folder (the org counts it with every other template whose Folder.Name is null).
 */
export function reachesParent(r: StoredRecord, lookup: FieldDescribe, parent: StoredRecord): boolean {
  return !(r.describe.name === 'EmailTemplate' && lookup.name === 'FolderId' && parent.describe.name !== 'Folder');
}
