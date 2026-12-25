// What Security.stripInaccessible leaves a user of a record, for each AccessType (cases tests/Tst_FieldAccess, Tst_UserModeAccess).

import type { FieldDescribe, SObjectDescribe } from '@napex/apex-model';
import type { AccessView } from '../access-view.ts';

export const ACCESS_TYPES = ['CREATABLE', 'READABLE', 'UPDATABLE', 'UPSERTABLE'] as const;
export type AccessType = (typeof ACCESS_TYPES)[number];

export const keepsObject = (view: AccessView, access: AccessType, d: SObjectDescribe): boolean =>
  access === 'READABLE' ? view.canObject(d, 'read') : access === 'CREATABLE' ? view.canObject(d, 'create') : access === 'UPDATABLE' ? view.canObject(d, 'edit') : view.canObject(d, 'create') && view.canObject(d, 'edit');

const schemaAllows = (access: AccessType, f: FieldDescribe): boolean => access === 'READABLE' || (access === 'CREATABLE' ? !!f.createable : access === 'UPDATABLE' ? !!f.updateable : !!f.createable && !!f.updateable);

export const keepsField = (view: AccessView, access: AccessType, d: SObjectDescribe, f: FieldDescribe): boolean =>
  keepsObject(view, access, d) && schemaAllows(access, f) && view.canField(d, f, access === 'READABLE' ? 'read' : 'edit', true);
