// Access to files: a ContentDocument and its versions go by the owner and the ContentDocumentLinks, and a link is seen by who sees what it links to (docs/explanation/design/access.md, case tests/Tst_FileAccess).

import { NotImplementedError, type SObjectDescribe, type SourceLoc } from '@napex/apex-model';
import { type OrgRun, rowsNamed, type StoredRecord, stringField as text } from '../../records/index.ts';
import { ALL, EDIT, type Level, NONE, READ } from './levels.ts';

export const FILE_NO_ACCESS = 'You do not have the level of access necessary to perform the operation you requested. Please contact the owner of the record or your administrator if access is necessary.';

export const isFile = (d: SObjectDescribe): boolean => d.name === 'ContentDocument' || d.name === 'ContentVersion';

export const isFileLink = (d: SObjectDescribe): boolean => d.name === 'ContentDocumentLink';

const USER = '005';
const ORGANIZATION = '00D';
const GROUPS = new Set(['00G', '0F9', '058']);

export interface FileViewer {
  run: OrgRun;
  loc: SourceLoc;
  userId: string;
  sees(record: StoredRecord): boolean;
}

export class Files {
  private links?: Map<string, StoredRecord[]>;
  private readonly viewer: FileViewer;

  constructor(viewer: FileViewer) {
    this.viewer = viewer;
  }

  private gap(what: string): NotImplementedError {
    return new NotImplementedError(what, this.viewer.loc);
  }

  private isMe(id: string): boolean {
    return id.slice(0, 15) === this.viewer.userId.slice(0, 15);
  }

  seesEntity(id: string): boolean {
    const prefix = id.slice(0, 3);
    if (prefix === USER || prefix === ORGANIZATION) return true;
    if (GROUPS.has(prefix)) throw this.gap('access to a file shared with a group or a library');
    const record = this.viewer.run.store.records.get(id);
    if (!record) throw this.gap('access to a file linked to a record the run does not hold');
    return !record.deleted && this.viewer.sees(record);
  }

  seesLink(link: StoredRecord): boolean {
    return this.seesEntity(text(link, 'LinkedEntityId') ?? '');
  }

  linksOf(documentId: string): StoredRecord[] {
    if (!this.links) {
      this.links = new Map();
      for (const link of rowsNamed(this.viewer.run, 'ContentDocumentLink')) {
        if (link.deleted) continue;
        const of = text(link, 'ContentDocumentId') ?? '';
        this.links.set(of, [...(this.links.get(of) ?? []), link]);
      }
    }
    return this.links.get(documentId) ?? [];
  }

  level(d: SObjectDescribe, rec: StoredRecord): Level {
    const document = d.name === 'ContentDocument' ? rec : this.viewer.run.store.records.get(text(rec, 'ContentDocumentId') ?? '');
    if (!document) throw this.gap(`access to a ${d.name} whose ContentDocument the run does not hold`);
    if (this.isMe(text(document, 'OwnerId') ?? '')) return ALL;
    if (this.isMe(text(rec, 'OwnerId') ?? '')) throw this.gap('access to a file whose version and document have different owners');
    let best: Level = NONE;
    for (const link of this.linksOf(document.id)) {
      const entity = text(link, 'LinkedEntityId') ?? '';
      const type = text(link, 'ShareType');
      if (type === 'I' || (entity.startsWith(USER) && !this.isMe(entity)) || (!this.isMe(entity) && !this.seesEntity(entity))) continue;
      if (type === 'C' && !this.isMe(entity)) throw this.gap('access to a file that a ContentDocumentLink of type C shares with other than a user');
      const given = type === 'C' ? EDIT : READ;
      if (given > best) best = given;
    }
    return best;
  }
}
