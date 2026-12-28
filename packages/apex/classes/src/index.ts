// Apex classes: what Apex code can call.

import type { NativeClasses } from '@napex/apex-model';
import { valueClasses } from '@napex/apex-values';
import * as apexClasses from './native-classes.ts';

export const builtInClasses: NativeClasses[] = [...Object.values(apexClasses), ...Object.values(valueClasses)];
export { auraErrorBody, fromAuraJson, toAuraJson } from './json/index.ts';
export { type VisualforceComponent, visualforceComponentsOf } from './visualforce/visualforce-components.ts';
export { type DataWeaveScript, dataWeaveScriptClasses } from './system/dataweave.ts';
export { fakeSource } from './managed-packages/fake-source.ts';
export { packageStub } from './managed-packages/package-stubs.ts';
export type { ClassSignature, PackageSignatures } from './managed-packages/signatures.ts';
