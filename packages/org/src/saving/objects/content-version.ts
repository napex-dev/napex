// Platform layer, family ContentVersion: a version makes its ContentDocument and the link that gives its owner access, fills its own fields, is refused without a file path, and its latest one is updated with its document (docs/explanation/design/saves.md).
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
// | Only the latest version is updated; an earlier one is refused after its before triggers, along with the refusals that follow | after customValidation | none | order/057, dml/1181, dml/1180 | object_reference: ContentVersion |
// | An update cannot give a file version a ContentUrl                                              | after customValidation   | none        | order/057, dml/1180                           | object_reference: ContentVersion         |
// | An update keeps the stored VersionData, though its triggers see the bytes sent; they see those bytes, or none, in later updates of the request | before beforeTriggers, before write | none | order/057, dml/1181 | none |
// | Trigger.old of a document a version saves is the document as first loaded in the request: as inserted, or as at its first save, Title, Description and sharing from the version then latest; a refusal or rollback drops what came after | after copies | none | order/058, tests/Tst_ContentDocumentOld | none |
// | A new version without a Description or sharing fields takes those of its document; the document takes those a version is given | before write, after write | none | order/059 | object_reference: ContentVersion |
// | The document takes the Title, and the Description and sharing fields given, and runs its update triggers, whatever was changed | after write | none | order/057, dml/1181, dml/1180 | object_reference: ContentDocument |
//
// | A version published to another user, or to a record the user may not read, is refused         | before customValidation  | none        | tests/Tst_FileAccess | object_reference: ContentVersion |
//
// Not built: a new OwnerId, the update of a version that has a ContentUrl, and every verb but insert, update and the refused delete of a ContentVersion (each a Gap). Documentation is under
// developer.salesforce.com/docs/atlas.en-us.object_reference.meta/object_reference/ (sforce_api_objects_contentversion.htm): where to look, never the evidence.

import { NotImplementedError, blobOf, boolean, findField, integer, string, type SObjectDescribe, type Value } from '@napex/apex-model';
import { stringField as text, type StoredFields, runningUserId } from '../../records/index.ts';
import { accessView, FILE_NO_ACCESS } from '../../access/index.ts';
import type { CreatedFields } from '../order-of-execution/types.ts';
import { failRow, refuseOnError } from '../order-of-execution/refusal.ts';
import { addedErrors } from '../order-of-execution/fire.ts';
import { record, sobject } from '../order-of-execution/rows.ts';
import { STANDARD, type PlatformFamily } from '../order-of-execution/save-plan.ts';
import { createdDescribe, liveRows, type Attempt, type AttemptRow, type Phase, type RowError } from '../order-of-execution/types.ts';

const PROBE = 'order/004-plan-probe-content-document.apex';
const DOCUMENT_PROBE = 'order/058-content-document-trigger-old.apex';

const BY = 'ContentVersion';

const field = (describe: SObjectDescribe, name: string, value: Value): [string, { name: string; value: Value }] => [name.toLowerCase(), { name: findField(describe, name)!.name, value }];

function put(describe: SObjectDescribe, fields: StoredFields, name: string, value: Value): void {
  const [key, slot] = field(describe, name, value);
  fields.set(key, slot);
}

interface ContentFile {
  bytes: Uint8Array | null;
  extension: string | null;
  fileType: string | null;
}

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

const NO_PATH: RowError = { code: 'FIELD_INTEGRITY_EXCEPTION', message: 'One of these fields must be set: PathOnClient, ContentUrl.', fields: [] };

const describeOf = (at: Attempt, name: string): SObjectDescribe => createdDescribe(at, name, 'ContentVersion');

const made = new WeakMap<AttemptRow, string>();

const fillForTriggers: Phase = (at) => {
  for (const row of at.rows) {
    if (row.kind === 'insert' && !sobject(row.record).fields.has('contentsize')) row.filled = new Map([field(at.describe, 'ContentSize', integer(0))]);
  }
};

const createDocument: Phase = (at) => {
  for (const row of liveRows(at)) {
    if (!row.incoming || addedErrors(row.incoming, row.kind)) continue;
    const { fields, describe } = sobject(row.incoming);
    if (refuseOrFillTitle(at, row, fields, describe)) continue;
    const location = text(fields, 'FirstPublishLocationId');
    if (location && (!at.store.records.get(location) || at.store.records.get(location)!.deleted)) {
      failRow(at, row, [{ code: 'INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY', message: FILE_NO_ACCESS, fields: ['LinkedEntityId'] }]);
      continue;
    }
    const refusal = location ? accessView(at.host.run, at.host.caller).publishRefusal(location) : undefined;
    if (refusal) {
      failRow(at, row, [refusal]);
      continue;
    }
    const documentId = text(fields, 'ContentDocumentId');
    if (documentId) {
      if (!at.store.records.get(documentId) || at.store.records.get(documentId)!.deleted) throw new NotImplementedError(`a ContentVersion of ${documentId}, a ContentDocument that is not there`, at.host.loc);
    } else {
      const doc = describeOf(at, 'ContentDocument');
      const inserted: CreatedFields = new Map([field(doc, 'Title', string(text(fields, 'Title') ?? ''))]);
      const privacy = fields.get('sharingprivacy')?.value;
      if (privacy && findField(doc, 'SharingPrivacy')) inserted.set(...field(doc, 'SharingPrivacy', privacy));
      const results = at.saveCreated(BY, 'ContentDocument', 'insert', [inserted]);
      if (refuseOnError(at, row, results)) continue;
      put(describe, fields, 'ContentDocumentId', string(results[0]!.id!));
      made.set(row, results[0]!.id!);
      if (findField(describe, 'FirstPublishLocationId') && !text(fields, 'FirstPublishLocationId')) put(describe, fields, 'FirstPublishLocationId', string(runningUserId(at.host.run)));
    }
  }
};

const titleOf = (path: string): string => {
  const name = path.slice(Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\')) + 1);
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(0, dot) : name;
};

function refuseOrFillTitle(at: Attempt, row: AttemptRow, fields: StoredFields, describe: SObjectDescribe): boolean {
  if (text(fields, 'Title')) return false;
  const path = text(fields, 'PathOnClient');
  if (path) {
    put(describe, fields, 'Title', string(titleOf(path)));
    return false;
  }
  if (text(fields, 'ContentUrl')) throw new NotImplementedError('a ContentVersion with a ContentUrl and no Title or PathOnClient', at.host.loc);
  failRow(at, row, [
    { code: 'REQUIRED_FIELD_MISSING', message: 'Required fields are missing: [Title]', fields: ['Title'] },
    { code: 'INVALID_ARGUMENT_TYPE', message: 'The argument is null or invalid.', fields: [] },
  ]);
  return true;
}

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

const FROM_DOCUMENT = ['Description', 'SharingOption', 'SharingPrivacy'];

function inheritFromDocument(at: Attempt, row: AttemptRow, fields: StoredFields, documentId: string): void {
  const document = at.store.records.get(documentId)!.fields;
  const given = sobject(row.record).fields;
  for (const name of FROM_DOCUMENT) {
    const key = name.toLowerCase();
    const f = findField(at.describe, name);
    const inherited = document.get(key)?.value;
    if (f && inherited && !given.has(key) && (fields.get(key)?.value?.v ?? f.defaultValue) === f.defaultValue) put(at.describe, fields, name, inherited);
  }
}

const fillOwnFields: Phase = (at) => {
  const { store, describe } = at;
  const added = new Map<string, number>();
  for (const row of liveRows(at)) {
    if (!row.incoming) continue;
    const { fields } = sobject(row.incoming);
    const path = text(fields, 'PathOnClient');
    if (path !== null && path.trim() !== path) put(describe, fields, 'PathOnClient', string(path.trim()));
    const documentId = text(fields, 'ContentDocumentId')!;
    if (!made.has(row)) inheritFromDocument(at, row, fields, documentId);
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

const linkAndFollow: Phase = (at) => {
  const { host } = at;
  const link = describeOf(at, 'ContentDocumentLink');
  const doc = describeOf(at, 'ContentDocument');
  for (const row of liveRows(at)) {
    if (!row.savedAs) continue;
    const stored = at.store.records.get(row.savedAs)!.fields;
    at.host.run.entityCache.versionData.set(row.savedAs, stored.get('versiondata')?.value ?? null);
    const documentId = text(stored, 'ContentDocumentId')!;
    if (made.has(row)) {
      const links: CreatedFields = new Map([
        field(link, 'ContentDocumentId', string(documentId)),
        field(link, 'LinkedEntityId', string(runningUserId(host.run))),
        field(link, 'ShareType', string('I')),
        field(link, 'Visibility', string('AllUsers')),
      ]);
      if (refuseOnError(at, row, at.saveCreated(BY, 'ContentDocumentLink', 'insert', [links]))) continue;
      const location = text(stored, 'FirstPublishLocationId');
      if (location && location !== runningUserId(host.run)) {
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
    for (const name of FROM_DOCUMENT) {
      const v = stored.get(name.toLowerCase())?.value;
      if (v !== undefined) update.set(name.toLowerCase(), { name, value: v });
    }
    refuseOnError(at, row, at.saveCreated(BY, 'ContentDocument', 'update', [update]));
  }
};

const showSentData: Phase = (at) => {
  for (const row of liveRows(at)) {
    if (!row.incoming) continue;
    const held = at.host.run.entityCache.versionData.get(row.id!) ?? null;
    const sent = sobject(row.record).fields.get('versiondata');
    put(at.describe, sobject(row.outgoing!).fields, 'VersionData', held);
    put(at.describe, sobject(row.incoming).fields, 'VersionData', sent ? sent.value : held);
  }
};

const NOT_LATEST = (title: string): RowError => ({ code: 'INVALID_STATUS', message: `You cannot update a version that is not the latest version of a document. Please use the latest version of document ${title}.`, fields: [] });

const BOTH_PATH_AND_URL: RowError = {
  code: 'FIELD_INTEGRITY_EXCEPTION',
  message: 'You cannot set both of these fields: PathOnClient ContentUrl.: Path On Client, Content URL',
  fields: ['PathOnClient', 'ContentUrl'],
};

const refuseUpdate: Phase = (at) => {
  for (const row of at.checked!) {
    if (addedErrors(row.incoming, row.kind)) continue;
    const stored = at.store.records.get(row.id!)!.fields;
    if (text(stored, 'ContentUrl')) throw new NotImplementedError('an update of a ContentVersion that has a ContentUrl', at.host.loc);
    const given = sobject(row.record).fields;
    const owner = given.get('ownerid');
    if (owner && (owner.value?.t === 'String' ? owner.value.v : null) !== text(stored, 'OwnerId')) throw new NotImplementedError('an update of the OwnerId of a ContentVersion', at.host.loc);
    const refusals: RowError[] = [];
    if (stored.get('islatest')?.value?.v === false) refusals.push(NOT_LATEST(text(at.store.records.get(text(stored, 'ContentDocumentId')!)!.fields, 'Title')!));
    if (text(given, 'ContentUrl')) refusals.push(BOTH_PATH_AND_URL);
    if (refusals.length) failRow(at, row, [...refusals, ...(at.errors.get(row.index) ?? [])]);
  }
};

const keepData: Phase = (at) => {
  for (const row of liveRows(at)) {
    const { fields } = sobject(row.incoming!);
    const sent = fields.get('versiondata')?.value ?? null;
    row.shown = new Map([field(at.describe, 'VersionData', sent)]);
    at.host.run.entityCache.versionData.set(row.id!, sent);
    put(at.describe, fields, 'VersionData', at.store.records.get(row.id!)!.fields.get('versiondata')?.value ?? null);
  }
};

const followUpdate: Phase = (at) => {
  const doc = describeOf(at, 'ContentDocument');
  for (const row of liveRows(at)) {
    if (!row.savedAs) continue;
    const stored = at.store.records.get(row.savedAs)!.fields;
    const documentId = text(stored, 'ContentDocumentId');
    if (!documentId) continue;
    const given = sobject(row.record).fields;
    const update: CreatedFields = new Map([field(doc, 'Id', string(documentId)), field(doc, 'Title', string(text(stored, 'Title')!))]);
    for (const name of ['Description', 'SharingOption', 'SharingPrivacy']) {
      const key = name.toLowerCase();
      if (given.has(key)) update.set(key, { name, value: stored.get(key)?.value ?? null });
    }
    refuseOnError(at, row, at.saveCreated(BY, 'ContentDocument', 'update', [update]));
  }
};

const FROM_LATEST_VERSION = ['Title', 'Description', 'SharingOption', 'SharingPrivacy'];

function firstLoaded(at: Attempt, stored: StoredFields): StoredFields {
  const shown = new Map(stored);
  const latest = at.store.records.get(text(stored, 'LatestPublishedVersionId') ?? '')?.fields;
  for (const name of latest ? FROM_LATEST_VERSION : []) {
    const key = name.toLowerCase();
    if (latest!.has(key) && findField(at.describe, name)) shown.set(key, { name, value: latest!.get(key)!.value });
  }
  return shown;
}

function holdAsFirstLoaded(at: Attempt, id: string, stored: StoredFields): StoredFields {
  const { documents } = at.host.run.entityCache;
  const held = documents.get(id) ?? firstLoaded(at, stored);
  documents.set(id, held);
  return held;
}

const holdNewDocument: Phase = (at) => {
  for (const row of liveRows(at)) if (row.savedAs) holdAsFirstLoaded(at, row.savedAs, at.store.records.get(row.savedAs)!.fields);
};

const showFirstLoaded: Phase = (at) => {
  for (const row of liveRows(at)) if (row.prior) row.outgoing = record(at.describe, holdAsFirstLoaded(at, row.id!, row.prior.fields), true);
};

const holdDocument: Phase = (at) => {
  for (const row of liveRows(at)) if (row.prior) holdAsFirstLoaded(at, row.id!, row.prior.fields);
};

const documentInsertPlan = STANDARD.after('write', holdNewDocument, { touches: [] }).pinnedBy(PROBE);

const documentUpdatePlan = STANDARD.after('copies', holdDocument, { touches: [] }).pinnedBy(DOCUMENT_PROBE);

const documentFollowPlan = STANDARD.after('copies', showFirstLoaded, { touches: [] }).pinnedBy(DOCUMENT_PROBE);

const updatePlan = STANDARD.before('beforeTriggers', showSentData, { touches: ['VersionData'] })
  .after('customValidation', refuseUpdate, { touches: ['ContentUrl', 'OwnerId', 'IsLatest'] })
  .before('write', keepData, { touches: ['VersionData'] })
  .after('write', followUpdate, { touches: ['ContentDocumentId', 'Title', 'Description', 'SharingOption', 'SharingPrivacy'] })
  .pinnedBy('order/057-content-version-update-plan.apex');

const insertPlan = STANDARD.before('beforeTriggers', fillForTriggers, { touches: ['ContentSize'] })
  .before('customValidation', createDocument, { touches: ['ContentDocumentId', 'Title', 'PathOnClient', 'ContentUrl'] })
  .after('customValidation', refuseNoFile, { touches: ['PathOnClient', 'ContentUrl', 'VersionData'] })
  .before('write', fillOwnFields, { touches: ['PathOnClient', 'ContentDocumentId', 'VersionNumber', 'IsLatest', 'ContentSize', 'FileType', 'FileExtension', 'Description', 'SharingOption', 'SharingPrivacy'] })
  .after('write', linkAndFollow, { touches: ['ContentDocumentId', 'Title', 'ContentSize', 'FileType', 'FileExtension', 'Description', 'SharingOption', 'SharingPrivacy'] })
  .pinnedBy(PROBE);

export const contentVersion: PlatformFamily = {
  family: 'contentVersion',
  objects: [
    {
      object: 'ContentVersion',
      plans: { insert: insertPlan, update: updatePlan },
    },
    {
      object: 'ContentDocument',
      plans: { insert: { plain: 'no Apex can insert one' }, update: documentUpdatePlan, delete: { plain: 'its delete is standard' }, undelete: { plain: 'its undelete is standard' } },
    },
  ],
  created: [
    { object: 'ContentDocument', by: BY, plans: { insert: documentInsertPlan, update: documentFollowPlan } },
    { object: 'ContentDocumentLink', by: BY, plans: { insert: STANDARD.pinnedBy(PROBE) } },
  ],
};
