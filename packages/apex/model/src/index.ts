// The Apex model: what values, objects and native classes look like, for every part to share.
import type { UserSettings } from './contract.ts';

export * from './values.ts';
export * from './errors.ts';
export * from './api-version.ts';
export * from './namespaces.ts';
export * from './sobject-schema.ts';
export * from './unbuilt-automations.ts';
export * from './left-out.ts';
export * from './later-children.ts';
export * from './sobjects.ts';
export * from './ids.ts';
export * from './query.ts';
export * from './query-excerpt.ts';
export * from './filter-logic.ts';
export * from './date-functions.ts';
export * from './sosl.ts';
export * from './temporal.ts';
export * from './blob.ts';
export * from './org-settings.ts';
export * from './flows.ts';
export * from './census.ts';
export * from './feature.ts';
export * from './clock.ts';
export * from './java-hash.ts';
export * from './enum-constant.ts';
export * from './same-boxed.ts';
export * from './contract.ts';
export * from './heap-bytes.ts';

export const SCALAR_TYPE_NAMES: ReadonlySet<string> = new Set(['blob', 'boolean', 'date', 'datetime', 'decimal', 'double', 'id', 'integer', 'long', 'sobject', 'string', 'time']);

export const CUSTOM_METADATA_CLASS = '$CustomMetadata';

export const CUSTOM_SETTING_CLASS = '$CustomSetting';

export const DEFAULT_USER: UserSettings = { timeZone: 'GMT', locale: 'en_US' };
