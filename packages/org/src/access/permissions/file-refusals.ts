// The DML on files the org refuses: the delete of a ContentVersion, a new version of a file the user may not change, and who may share a file or change and delete its links (cases tests/Tst_FileAccess, tests/Tst_FileLinks).

import { NotImplementedError, sameId, sobjectOf, type ApexObject, type SourceLoc } from '@napex/apex-model';
import { rowsNamed, runningUserId, type OrgRun, type StoredRecord, stringField as text } from '../../records/index.ts';
import { FILE_NO_ACCESS } from '../sharing/files.ts';
import { EDIT, type Level, NONE } from '../sharing/levels.ts';
import type { Visibility } from '../sharing/sharing.ts';
import type { Refusal } from './save-refusals.ts';

type Check = (row: ApexObject) => Refusal | undefined;

export interface FileSaving {
  run: OrgRun;
  loc: SourceLoc;
  records: Visibility | null;
  userMode: boolean;
}

const USER = '005';

const crossReference = (message: string, fields: string[] = []): Refusal => ({ code: 'INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY', message, fields });

const readOnly = (message: string, fields: string[] = []): Refusal => ({ code: 'INSUFFICIENT_ACCESS_OR_READONLY', message, fields });

const badVisibility = (message: string): Refusal => ({ code: 'INVALID_FIELD_FOR_INSERT_UPDATE', message, fields: ['Visibility'] });

const badShareType = (message: string): Refusal => readOnly(message, ['ShareType']);

const NOT_FOR_ENTITY = 'The sharing type cannot be updated because updates are not currently supported for the linked Entity type.';

const given = (row: ApexObject, name: string): string | null | undefined => {
  const slot = sobjectOf(row)!.fields.get(name);
  if (!slot) return undefined;
  return slot.value?.t === 'String' ? slot.value.v : null;
};

const live = (saving: FileSaving, id: string | null | undefined): StoredRecord | undefined => {
  const record = id ? saving.run.store.records.get(id) : undefined;
  return record && !record.deleted ? record : undefined;
};

function levelOn(saving: FileSaving, documentId: string): Level | undefined {
  const document = live(saving, documentId);
  if (!document || !saving.records) return undefined;
  return saving.records.fileLevel(document);
}

const gap = (saving: FileSaving, what: string): NotImplementedError => new NotImplementedError(what, saving.loc);

const liveRows = (saving: FileSaving, sobject: string) => rowsNamed(saving.run, sobject).filter((r) => !r.deleted);

const linksOf = (saving: FileSaving, documentId: string): StoredRecord[] => liveRows(saving, 'ContentDocumentLink').filter((l) => sameId(text(l, 'ContentDocumentId') ?? '', documentId));

const publishedTo = (saving: FileSaving, documentId: string, entity: string): boolean =>
  liveRows(saving, 'ContentVersion').some((v) => sameId(text(v, 'ContentDocumentId') ?? '', documentId) && sameId(text(v, 'FirstPublishLocationId') ?? '', entity));

function versionRefusal(saving: FileSaving, row: ApexObject): Refusal | undefined {
  const documentId = given(row, 'contentdocumentid');
  const level = documentId ? levelOn(saving, documentId) : undefined;
  if (level === undefined || level >= EDIT) return undefined;
  return level === NONE ? crossReference(`insufficient access rights on cross-reference id: ${documentId!.slice(0, 15)}`) : crossReference(FILE_NO_ACCESS);
}

function targetRefusal(saving: FileSaving, entity: string): Refusal | undefined {
  if (!saving.records || !live(saving, entity) || saving.records.seesEntity(entity)) return undefined;
  if (saving.userMode) throw gap(saving, 'a ContentDocumentLink to a record the user may not read, in user mode');
  return { code: 'INVALID_CROSS_REFERENCE_KEY', message: 'invalid cross reference id', fields: [] };
}

function shareRefusal(saving: FileSaving, row: ApexObject, earlier: Set<string>): Refusal | undefined {
  const documentId = given(row, 'contentdocumentid');
  const entity = given(row, 'linkedentityid');
  if (!documentId || !entity || !live(saving, documentId)) return undefined;
  const unseen = targetRefusal(saving, entity);
  if (unseen) return unseen;
  const level = levelOn(saving, documentId);
  if (level === NONE) return crossReference(FILE_NO_ACCESS, ['ContentDocumentId']);
  if (given(row, 'sharetype') === 'C') {
    if (entity.startsWith('00D') || entity.startsWith('00G')) throw gap(saving, 'a ContentDocumentLink of type C to an organization or a group');
    if (!entity.startsWith(USER) || (level !== undefined && level < EDIT)) return badShareType('Invalid sharing type C');
  }
  const pair = `${documentId.slice(0, 15)} ${entity.slice(0, 15)}`;
  if (linksOf(saving, documentId).some((l) => sameId(text(l, 'LinkedEntityId') ?? '', entity))) {
    return { code: 'DUPLICATE_VALUE', message: `Document with ID: ${documentId.slice(0, 15)} is already linked with the entity with ID: ${entity.slice(0, 15)}`, fields: ['LinkedEntityId'] };
  }
  if (earlier.has(pair)) throw gap(saving, 'two ContentDocumentLinks of one file and one entity in one statement');
  earlier.add(pair);
  return undefined;
}

interface Link {
  documentId: string;
  entity: string;
  shareType: string;
  visibility: string;
  level: Level | undefined;
  mine: boolean;
}

function linkNamed(saving: FileSaving, row: ApexObject): Link | undefined {
  const held = live(saving, given(row, 'id'));
  if (!held) return undefined;
  const documentId = text(held, 'ContentDocumentId') ?? '';
  const entity = text(held, 'LinkedEntityId') ?? '';
  return { documentId, entity, shareType: text(held, 'ShareType') ?? '', visibility: text(held, 'Visibility') ?? '', level: levelOn(saving, documentId), mine: sameId(entity, runningUserId(saving.run)) };
}

function unlinkRefusal(saving: FileSaving, link: Link): Refusal | undefined {
  const { level } = link;
  if (level === undefined || level >= EDIT) return undefined;
  const allowed = level > NONE && (link.mine || link.shareType === 'I' || publishedTo(saving, link.documentId, link.entity));
  return allowed ? undefined : readOnly('insufficient access rights on object id');
}

function visibilityRefusal(saving: FileSaving, link: Link, visibility: string | null | undefined): Refusal | undefined {
  if (visibility === undefined || visibility === link.visibility) return undefined;
  if (visibility !== 'InternalUsers' || link.visibility !== 'AllUsers') throw gap(saving, `changing the Visibility of a ContentDocumentLink from ${link.visibility} to ${visibility}`);
  if (link.entity.startsWith('00D') || link.entity.startsWith('00G')) throw gap(saving, 'changing the Visibility of a ContentDocumentLink to an organization or a group');
  return badVisibility(link.shareType === 'I' || !link.entity.startsWith(USER) ? 'Visibility InternalUsers is not permitted for this linked record.' : 'Visibility cannot be updated for this linked record through the api.');
}

function shareTypeRefusal(saving: FileSaving, link: Link, shareType: string | null | undefined): Refusal | undefined {
  if (shareType === undefined || shareType === link.shareType) return undefined;
  const unrecorded = () => gap(saving, `changing the ShareType of a ContentDocumentLink from ${link.shareType} to ${shareType}`);
  if (link.shareType === 'I') return badShareType(`Invalid sharing type ${shareType}`);
  if (shareType !== 'C' && shareType !== 'V') throw unrecorded();
  if (!link.entity.startsWith(USER)) {
    if (shareType !== 'C' || link.entity.startsWith('00D') || link.entity.startsWith('00G')) throw unrecorded();
    return badShareType(publishedTo(saving, link.documentId, link.entity) ? 'Invalid sharing type C' : NOT_FOR_ENTITY);
  }
  if (link.level === undefined || link.level >= EDIT) return undefined;
  if (shareType === 'C') return badShareType(NOT_FOR_ENTITY);
  throw unrecorded();
}

function relinkRefusal(saving: FileSaving, row: ApexObject, link: Link): Refusal | undefined {
  if (link.level === NONE) return crossReference('insufficient access rights on cross-reference id');
  const visibility = visibilityRefusal(saving, link, given(row, 'visibility'));
  const shareType = shareTypeRefusal(saving, link, given(row, 'sharetype'));
  if (visibility && shareType) throw gap(saving, 'a refused change of both the Visibility and the ShareType of a ContentDocumentLink');
  return visibility ?? shareType;
}

function refusalOf(saving: FileSaving, row: ApexObject, verb: string, earlier: Set<string>): Refusal | undefined {
  const s = sobjectOf(row);
  if (!s) return undefined;
  const rowVerb = verb === 'upsert' ? (given(row, 'id') ? 'update' : 'insert') : verb;
  if (s.describe.name === 'ContentVersion') {
    if (rowVerb === 'insert') return versionRefusal(saving, row);
    if (rowVerb !== 'delete') return undefined;
    const message = 'DML operation DELETE not allowed on ContentVersion';
    return { code: 'DELETE_FAILED', message, fields: [], thrown: { type: 'System.TypeException', message } };
  }
  if (s.describe.name !== 'ContentDocumentLink') return undefined;
  if (rowVerb === 'insert') {
    if (given(row, 'sharetype') === 'I') return badShareType('Invalid sharing type I');
    return shareRefusal(saving, row, earlier);
  }
  const link = rowVerb === 'update' || rowVerb === 'delete' ? linkNamed(saving, row) : undefined;
  if (!link) return undefined;
  return rowVerb === 'delete' ? unlinkRefusal(saving, link) : relinkRefusal(saving, row, link);
}

export function withFileRefusals(saving: FileSaving, rows: ApexObject[], verb: string, allOrNone: boolean, check: Check | undefined): Check | undefined {
  const names = rows.map((row) => sobjectOf(row)?.describe.name);
  if (!names.some((name) => name === 'ContentVersion' || name === 'ContentDocumentLink')) return check;
  const earlier = new Set<string>();
  const refusals = new Map(rows.map((row) => [row, refusalOf(saving, row, verb, earlier)]));
  if (![...refusals.values()].some((r) => r)) return check;
  return (row) => {
    const refusal = refusals.get(row);
    if (refusal && verb === 'delete' && !allOrNone && sobjectOf(row)!.describe.name === 'ContentVersion') throw new NotImplementedError('a partial delete of a ContentVersion', saving.loc);
    return refusal ?? check?.(row);
  };
}
