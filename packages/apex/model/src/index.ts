// The Apex model: what values, objects and native classes look like, for every part to share.
import type { UserSettings } from './contract.ts';

export * from './values.ts';
export * from './errors.ts';
export * from './namespaces.ts';
export * from './sobject-schema.ts';
export * from './sobjects.ts';
export * from './ids.ts';
export * from './query.ts';
export * from './filter-logic.ts';
export * from './date-functions.ts';
export * from './sosl.ts';
export * from './temporal.ts';
export * from './blob.ts';
export * from './org-settings.ts';
export * from './flows.ts';
export * from './census.ts';
export * from './clock.ts';
export * from './java-hash.ts';
export * from './contract.ts';

export const CUSTOM_METADATA_CLASS = '$CustomMetadata';

export const CUSTOM_SETTING_CLASS = '$CustomSetting';

export const DEFAULT_USER: UserSettings = { timeZone: 'GMT', locale: 'en_US' };
