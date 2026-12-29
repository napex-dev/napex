// Access: what the running user may do.

export { type Caller, inMode } from './access-mode.ts';
export { accessView, type AccessView } from './access-view.ts';
export { BUILT_IN_PROFILE_SET, type ObjectOp, SOURCE_PROFILE } from './permissions/object-and-field-access.ts';
export { idOf } from './permissions/save-refusals.ts';
export { classEntry } from './permissions/class-entry.ts';
export { noteFormerOwner } from './sharing/former-owners.ts';
export { undescribed, unseen } from './permissions/hidden-fields.ts';
export { type FieldGrant, type ObjectGrant, packageFieldGrants, packageObjectGrants, takesPackageGrants, type InstallKind } from './permissions/package-grants.ts';
export { takesFieldPermissions } from './permissions/permissionable-fields.ts';
export type { RecordGrants } from './sharing/sharing.ts';
export { FILE_NO_ACCESS } from './sharing/files.ts';
export { ACCESS_TYPES, type AccessType, keepsField, keepsObject } from './permissions/inaccessible.ts';
export { type AccessDecision, stripInaccessible } from './permissions/strip-inaccessible.ts';
