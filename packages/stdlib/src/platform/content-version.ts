// Platform layer, family ContentVersion: a version makes its ContentDocument and the link that gives its owner access, fills its own fields, and is refused without a file path (docs/explanation/design/saves.md).
//
// | Behaviour                                                                                     | Phase                    | Org setting | Case                                          | Documentation                            |
// | --------------------------------------------------------------------------------------------- | ------------------------ | ----------- | --------------------------------------------- | ---------------------------------------- |
// | A version with no ContentDocumentId makes its ContentDocument, which runs its own triggers    | before customValidation  | none        | order/004, dml/100                            | object_reference: ContentVersion         |
// | Before triggers see no ContentDocumentId, after triggers see one                              | before customValidation  | none        | order/004                                     | object_reference: ContentVersion         |
// | A version with a path and no VersionData is refused as a missing required field (the describe says it may be null) | after customValidation   | none        | dml/100, dml/156                              | object_reference: ContentVersion         |
// | A version with neither PathOnClient nor ContentUrl is refused, after its document was made    | after customValidation   | none        | order/004, dml/126, dml/156                   | object_reference: ContentVersion         |
// | A version with no Title takes the file name of its PathOnClient; with neither it is refused with two errors (Title required, INVALID_ARGUMENT_TYPE) | before customValidation  | none        | dml/156                                       | object_reference: ContentVersion         |
// | VersionNumber, IsLatest, ContentSize, FileType, FileExtension are filled; earlier versions stop being the latest | before write | none     | dml/100, dml/120, dml/121, dml/129, order/004 | object_reference: ContentVersion         |
// | The new document gets a ContentDocumentLink for the owner (ShareType I, Visibility AllUsers)  | after write              | none        | order/004                                     | object_reference: ContentDocumentLink    |
// | The document follows the latest version (Title, size, file type) and runs its update triggers | after write              | none        | order/004, dml/120, dml/127                   | object_reference: ContentDocument        |
// | Created documents and links are not DML statements; they have audit fields                    | created plans            | none        | order/004                                     | none                                     |
//
// | FirstPublishLocationId defaults to the owner on a new document; one that names a record (ShareType V link) is shared with it; one that is no record is refused | before customValidation, after write | none | dml/140 | object_reference: ContentVersion |
//
// Not built: every verb but insert of a ContentVersion (a Gap). Documentation is under
// developer.salesforce.com/docs/atlas.en-us.object_reference.meta/object_reference/ (sforce_api_objects_contentversion.htm): where to look, never the evidence.

import { NotImplementedError, blobOf, boolean, findField, integer, string, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { stringField as text, type StoredFields } from '../order-of-execution/stored-row.ts';
import type { CreatedFields } from '../order-of-execution/created.ts';
import { failRow, refuseOnError } from '../order-of-execution/custom-validation.ts';
import { addedError } from '../order-of-execution/fire.ts';
import { sobject } from '../order-of-execution/rows.ts';
import { STANDARD, type PlatformFamily } from '../order-of-execution/save-plan.ts';
import { createdDescribe, liveRows, type Attempt, type AttemptRow, type Phase, type RowError } from '../order-of-execution/types.ts';
import { runningUserId } from '../userinfo.ts';

/** The plan probe that pinned the plans of the records a ContentVersion creates. */
const PROBE = 'order/004-plan-probe-content-document.apex';

const BY = 'ContentVersion';

const field = (describe: SObjectDescribe, name: string, value: Value): [string, { name: string; value: Value }] => [name.toLowerCase(), { name: findField(describe, name)!.name, value }];

function put(describe: SObjectDescribe, fields: StoredFields, name: string, value: Value): void {
  const [key, slot] = field(describe, name, value);
  fields.set(key, slot);
}

/** What a ContentVersion's data and file name give it: its size and the FileType and extension the org derives. */
interface ContentFile {
  bytes: Uint8Array | null;
  extension: string | null;
  fileType: string | null;
}

/** The FileType of an extension, as the org names it (cases dml/121-125). An extension it does not know, or none at all, is UNKNOWN. */
const FILE_TYPES: Record<string, string> = {
  docx: 'WORD_X',
  xlsx: 'EXCEL_X',
  pptx: 'POWER_POINT_X',
  doc: 'WORD',
  xls: 'EXCEL',
  ppt: 'POWER_POINT',
  docm: 'WORD_M',
  xlsm: 'EXCEL_M',
  pdf: 'PDF',
  jpg: 'JPG',
  jpeg: 'JPEG',
  png: 'PNG',
  gif: 'GIF',
  bmp: 'BMP',
  svg: 'SVG',
  tif: 'TIF',
  csv: 'CSV',
  txt: 'TEXT',
  zip: 'ZIP',
  json: 'JSON',
  xml: 'XML',
  html: 'HTML',
  htm: 'HTM',
  rtf: 'RTF',
  log: 'LOG',
  md: 'MARKDOWN',
  msg: 'MSG',
};

function contentFile(fields: StoredFields): ContentFile {
  const name = (text(fields, 'PathOnClient') ?? '').trim();
  const raw = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1) : '';
  const extension = raw.trim() === '' ? null : raw.trim().toLowerCase();
  return { bytes: blobOf(fields.get('versiondata')?.value) ?? null, extension, fileType: (extension !== null && FILE_TYPES[raw.toLowerCase()]) || 'UNKNOWN' };
}

/** A ContentVersion needs a PathOnClient or a ContentUrl (case dml/126). */
const NO_PATH: RowError = { code: 'FIELD_INTEGRITY_EXCEPTION', message: 'One of these fields must be set: PathOnClient, ContentUrl.', fields: [] };

/** What the org says of a FirstPublishLocationId that is no record the user can see (case dml/140). */
const NO_ACCESS = 'You do not have the level of access necessary to perform the operation you requested. Please contact the owner of the record or your administrator if access is necessary.';

const describeOf = (at: Attempt, name: string): SObjectDescribe => createdDescribe(at, name, 'ContentVersion');

/** The documents this attempt made, by row: the after-write phase links only those. */
const made = new WeakMap<AttemptRow, string>();

/** Before triggers see a ContentSize of 0, not null, and nothing else of what the org fills (case order/004). */
const fillForTriggers: Phase = (at) => {
  for (const row of at.rows) {
    if (row.kind === 'insert' && !sobject(row.record).fields.has('contentsize')) row.filled = new Map([field(at.describe, 'ContentSize', integer(0))]);
  }
};

/**
 * A version with no ContentDocumentId makes its document now, with the document's own plan (its insert triggers run, one row at a time),
 * and is then refused when it has no path: the document was made first (case order/004). Before triggers saw no ContentDocumentId; the
 * required check sees one. A version of a document that is not there is not recorded.
 */
const createDocument: Phase = (at) => {
  for (const row of liveRows(at)) {
    if (!row.incoming || addedError(row.incoming)) continue;
    const { fields, describe } = sobject(row.incoming);
    if (refuseOrFillTitle(at, row, fields, describe)) continue;
    const location = text(fields, 'FirstPublishLocationId');
    if (location && (!at.store.records.get(location) || at.store.records.get(location)!.deleted)) {
      failRow(at, row, [{ code: 'INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY', message: NO_ACCESS, fields: ['LinkedEntityId'] }]);
      continue;
    }
    const documentId = text(fields, 'ContentDocumentId');
    if (documentId) {
      if (!at.store.records.get(documentId) || at.store.records.get(documentId)!.deleted) throw new NotImplementedError(`a ContentVersion of ${documentId}, a ContentDocument that is not there`, at.ctx.loc);
    } else {
      const doc = describeOf(at, 'ContentDocument');
      const results = at.saveCreated(BY, 'ContentDocument', 'insert', [new Map([field(doc, 'Title', string(text(fields, 'Title') ?? ''))])]);
      if (refuseOnError(at, row, results)) continue;
      put(describe, fields, 'ContentDocumentId', string(results[0]!.id!));
      made.set(row, results[0]!.id!);
      // The first publish location is the record the file is published to, the owner when none is named (case dml/140).
      if (findField(describe, 'FirstPublishLocationId') && !text(fields, 'FirstPublishLocationId')) put(describe, fields, 'FirstPublishLocationId', string(runningUserId(at.ctx)));
    }
  }
};

/** The Title of a file path: its file name without the extension (case dml/156: `folder/file.txt` is "file"). */
const titleOf = (path: string): string => {
  const name = path.slice(Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\')) + 1);
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(0, dot) : name;
};

/**
 * A version with no Title takes it from its PathOnClient, so the required check does not miss it. With neither, the org refuses it with two
 * errors: Title required, and INVALID_ARGUMENT_TYPE (case dml/156). Returns whether the row was refused.
 */
function refuseOrFillTitle(at: Attempt, row: AttemptRow, fields: StoredFields, describe: SObjectDescribe): boolean {
  if (text(fields, 'Title')) return false;
  const path = text(fields, 'PathOnClient');
  if (path) {
    put(describe, fields, 'Title', string(titleOf(path)));
    return false;
  }
  if (text(fields, 'ContentUrl')) throw new NotImplementedError('a ContentVersion with a ContentUrl and no Title or PathOnClient', at.ctx.loc);
  failRow(at, row, [
    { code: 'REQUIRED_FIELD_MISSING', message: 'Required fields are missing: [Title]', fields: ['Title'] },
    { code: 'INVALID_ARGUMENT_TYPE', message: 'The argument is null or invalid.', fields: [] },
  ]);
  return true;
}

/**
 * The refusals of a version's file, after the checks: with no file path (case dml/126; the document was made before, case order/004), whatever
 * its data; with a path and no VersionData, as a missing required field, though the describe says it may be null (cases dml/100, dml/156).
 */
const refuseNoFile: Phase = (at) => {
  for (const row of liveRows(at)) {
    if (!row.incoming) continue;
    const { fields } = sobject(row.incoming);
    if ((text(fields, 'PathOnClient') ?? '') === '' && !text(fields, 'ContentUrl')) {
      failRow(at, row, [NO_PATH]);
      continue;
    }
    const data = fields.get('versiondata')?.value ?? null;
    if (data === null || (data.t === 'String' && data.v === '')) failRow(at, row, [{ code: 'REQUIRED_FIELD_MISSING', message: 'Required fields are missing: [VersionData]', fields: ['VersionData'] }]);
  }
};

/**
 * Fills the version's own fields as it is stored (after the before triggers, which saw none): the number after the document's earlier
 * versions, which stop being the latest, and the size, FileType and extension of its file (cases dml/100, 120-129).
 */
const fillOwnFields: Phase = (at) => {
  const { store, describe } = at;
  const added = new Map<string, number>();
  for (const row of liveRows(at)) {
    if (!row.incoming) continue;
    const { fields } = sobject(row.incoming);
    const path = text(fields, 'PathOnClient');
    if (path !== null && path.trim() !== path) put(describe, fields, 'PathOnClient', string(path.trim()));
    const documentId = text(fields, 'ContentDocumentId')!;
    let versions = added.get(documentId) ?? 0;
    for (const r of store.records.rowsOf(describe)) {
      if (r.fields.get('contentdocumentid')?.value?.v !== documentId) continue;
      versions++;
      store.records.update(r.id, (held) => put(r.describe, held, 'IsLatest', boolean(false)), { asIs: true });
    }
    added.set(documentId, versions + 1);
    const { bytes, extension, fileType } = contentFile(fields);
    put(describe, fields, 'VersionNumber', string(String(versions + 1)));
    put(describe, fields, 'IsLatest', boolean(true));
    if (bytes) put(describe, fields, 'ContentSize', integer(bytes.length));
    put(describe, fields, 'FileType', string(fileType!));
    if (extension) put(describe, fields, 'FileExtension', string(extension));
    else fields.delete('fileextension');
  }
};

/**
 * Once the version is stored: a new document gets its owner's link, and the document follows this version, with its own update plan, before
 * the version's after triggers (case order/004). The document's Title, size and file type follow the latest version (case dml/120).
 */
const linkAndFollow: Phase = (at) => {
  const { ctx } = at;
  const link = describeOf(at, 'ContentDocumentLink');
  const doc = describeOf(at, 'ContentDocument');
  for (const row of liveRows(at)) {
    if (!row.savedAs) continue;
    const stored = at.store.records.get(row.savedAs)!.fields;
    const documentId = text(stored, 'ContentDocumentId')!;
    if (made.has(row)) {
      const links: CreatedFields = new Map([
        field(link, 'ContentDocumentId', string(documentId)),
        field(link, 'LinkedEntityId', string(runningUserId(ctx))),
        field(link, 'ShareType', string('I')),
        field(link, 'Visibility', string('AllUsers')),
      ]);
      if (refuseOnError(at, row, at.saveCreated(BY, 'ContentDocumentLink', 'insert', [links]))) continue;
      // A file published to a record is shared with it: ShareType V, the record's viewers (case dml/140).
      const location = text(stored, 'FirstPublishLocationId');
      if (location && location !== runningUserId(ctx)) {
        const shared: CreatedFields = new Map([
          field(link, 'ContentDocumentId', string(documentId)),
          field(link, 'LinkedEntityId', string(location)),
          field(link, 'ShareType', string('V')),
          field(link, 'Visibility', string('AllUsers')),
        ]);
        if (refuseOnError(at, row, at.saveCreated(BY, 'ContentDocumentLink', 'insert', [shared]))) continue;
      }
    }
    const update: CreatedFields = new Map([field(doc, 'Id', string(documentId)), field(doc, 'LatestPublishedVersionId', string(row.savedAs)), field(doc, 'Title', string(text(stored, 'Title') ?? ''))]);
    for (const name of ['ContentSize', 'FileType', 'FileExtension']) {
      const v = stored.get(name.toLowerCase())?.value;
      if (v) update.set(name.toLowerCase(), { name, value: v });
      else update.set(name.toLowerCase(), { name, value: null });
    }
    refuseOnError(at, row, at.saveCreated(BY, 'ContentDocument', 'update', [update]));
  }
};

const insertPlan = STANDARD.before('beforeTriggers', fillForTriggers, { touches: ['ContentSize'] })
  .before('customValidation', createDocument, { touches: ['ContentDocumentId', 'Title', 'PathOnClient', 'ContentUrl'] })
  .after('customValidation', refuseNoFile, { touches: ['PathOnClient', 'ContentUrl', 'VersionData'] })
  .before('write', fillOwnFields, { touches: ['PathOnClient', 'ContentDocumentId', 'VersionNumber', 'IsLatest', 'ContentSize', 'FileType', 'FileExtension'] })
  .after('write', linkAndFollow, { touches: ['ContentDocumentId', 'Title', 'ContentSize', 'FileType', 'FileExtension'] })
  .pinnedBy(PROBE);

export const contentVersion: PlatformFamily = {
  family: 'contentVersion',
  objects: [
    {
      object: 'ContentVersion',
      plans: { insert: insertPlan },
    },
  ],
  created: [
    { object: 'ContentDocument', by: BY, plans: { insert: STANDARD.pinnedBy(PROBE), update: STANDARD.pinnedBy(PROBE) } },
    { object: 'ContentDocumentLink', by: BY, plans: { insert: STANDARD.pinnedBy(PROBE) } },
  ],
};
