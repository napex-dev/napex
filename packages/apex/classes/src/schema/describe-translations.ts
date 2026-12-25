// Describe labels for the running user: the source translation where there is one, else the master label of a custom object or field; a standard one in another language is a Gap (cases tests/Tst_TranslatedLabels, Tst_Q90Describe).
import { NotImplementedError, type NativeContext, type SObjectDescribe } from '@napex/apex-model';
import { runningLanguage } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';

const translationOf = (ctx: NativeContext, d: SObjectDescribe) => (d.translations ? d.translations[runningLanguage(orgRun(ctx), ctx.loc)] : undefined);

const CUSTOM_NAME = /__[a-z]+$/i;

function untranslated(ctx: NativeContext, name: string, master: string | undefined): string | undefined {
  const language = runningLanguage(orgRun(ctx), ctx.loc);
  if (language !== 'en_US' && !CUSTOM_NAME.test(name)) throw new NotImplementedError(`the label of ${name} in the language ${language}`, ctx.loc);
  return master;
}

export const objectLabel = (ctx: NativeContext, d: SObjectDescribe, plural: boolean): string | undefined =>
  (plural ? translationOf(ctx, d)?.labelPlural : translationOf(ctx, d)?.label) ?? untranslated(ctx, d.name, plural ? d.labelPlural : d.label);

export const fieldLabel = (ctx: NativeContext, d: SObjectDescribe, field: string, master: string | undefined): string | undefined =>
  translationOf(ctx, d)?.fields?.[field] ?? untranslated(ctx, field, master);
