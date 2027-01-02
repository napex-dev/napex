// Opening a project: finds it, reads its flags, source and schema, and keeps its caches.

export { cacheRoot, clearProjectCache, folderParseCache, parseCacheDir, projectCacheDir, testTimesFile } from './cache.ts';
export { inFullRunTurn } from './full-run.ts';
export { installGrantsOf } from './install-grants.ts';
export { takeFreeLock, withFirstFreeLock, withMachineLock, type LockHolder, type LockOptions } from './machine-lock.ts';
export { findProjectRoot, openProject, projectSchema, type OpenedProject } from './open.ts';
export { fakeClasses, readSignatures, signedClasses, packageStubs } from './packages.ts';
export * from './rc.ts';
export { type ProjectFlags } from './settings.ts';
export { readSfdxProject } from './sfdx-project.ts';
export { codeOnly, withoutComments } from './source/comments-blanked.ts';
export { readFeatureParameters } from './source/feature-parameters.ts';
export { parseLabels, readLabels } from './source/labels.ts';
export { readComponents, readPages } from './source/pages.ts';
export { readLightningComponents } from './source/lightning-components.ts';
export * from './source/sources.ts';
export { userClasses } from './user-classes.ts';
export { variantRecordTypes } from './variants.ts';
