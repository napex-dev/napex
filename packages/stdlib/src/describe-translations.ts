// The labels a describe gives the running user: the object's translation in the user's language (source `objectTranslations`) where there is one, else the master label.
// An object's label is recorded in an org (case tests/Tst_TranslatedLabels); a field's is a judgment (docs/explanation/design/principles.md): the Apex reference says only that the label
// can be localized, and the org kept the master label of a translated custom field in every describe the case tried, so it is the part a later recording can replace.

import type { NativeContext, SObjectDescribe } from '@napex/plugin-api';
import { runningLanguage } from './userinfo.ts';

/** The running user's translation of the object, if it has one in the user's language. */
const translationOf = (ctx: NativeContext, d: SObjectDescribe) => (d.translations ? d.translations[runningLanguage(ctx)] : undefined);

export const objectLabel = (ctx: NativeContext, d: SObjectDescribe, plural: boolean): string | undefined =>
  (plural ? translationOf(ctx, d)?.labelPlural ?? d.labelPlural : translationOf(ctx, d)?.label ?? d.label);

export const fieldLabel = (ctx: NativeContext, d: SObjectDescribe, field: string, master: string | undefined): string | undefined =>
  translationOf(ctx, d)?.fields?.[field] ?? master;
