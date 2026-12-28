// Describe labels for the running user: the source translation where there is one, else the platform's label in the user's language, else the master label of a custom object or field; what the platform's labels lack is a Gap (cases tests/Tst_TranslatedLabels, Tst_StandardLabelLanguages, Tst_Q90Describe).
import { NotImplementedError, type NativeContext, type ObjectTranslation, type SObjectDescribe } from '@napex/apex-model';
import { programOf } from '@napex/apex-model/host';
import { runningLanguage } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';

const MASTER_LANGUAGE = 'en_US';
const DERIVED_OBJECT = /^(.+)__(share|history|feed|changeevent)$/i;
const CUSTOM_FIELD = /__(?!s$)[a-z]+$/i;

const suffixOf = (name: string): string | undefined => /__([a-z]+)$/i.exec(name)?.[1]?.toLowerCase();

function platformLabels(ctx: NativeContext, d: SObjectDescribe, language: string): ObjectTranslation | undefined {
  const labels = programOf(ctx).standardLabels(language);
  const suffix = suffixOf(d.name);
  return suffix ? labels?.customKinds[d.customSetting ? 'customsetting' : suffix] : labels?.objects[d.name];
}

function untranslated(ctx: NativeContext, name: string, language: string): never {
  throw new NotImplementedError(`the label of ${name} in the language ${language}`, ctx.loc);
}

export function objectLabel(ctx: NativeContext, d: SObjectDescribe, plural: boolean): string | undefined {
  const language = runningLanguage(orgRun(ctx), ctx.loc);
  const form = plural ? 'labelPlural' : 'label';
  const own = d.translations?.[language]?.[form];
  if (own !== undefined) return own;
  if (language === MASTER_LANGUAGE) return d[form];
  const derived = DERIVED_OBJECT.exec(d.name);
  if (!derived && suffixOf(d.name)) return d[form];
  const label = platformLabels(ctx, d, language)?.[form] ?? untranslated(ctx, d.name, language);
  if (!derived) return label;
  const parent = ctx.sobject(`${derived[1]}__c`) ?? untranslated(ctx, d.name, language);
  const parentLabel = objectLabel(ctx, parent, false) ?? untranslated(ctx, d.name, language);
  return label.replace('{0}', () => parentLabel);
}

export function fieldLabel(ctx: NativeContext, d: SObjectDescribe, field: string, master: string | undefined): string | undefined {
  const language = runningLanguage(orgRun(ctx), ctx.loc);
  const own = d.translations?.[language]?.fields?.[field];
  if (own !== undefined) return own;
  if (language === MASTER_LANGUAGE || CUSTOM_FIELD.test(field)) return master;
  if (field === 'Name' && suffixOf(d.name) === 'c' && !d.customSetting) return master;
  return platformLabels(ctx, d, language)?.fields?.[field] ?? untranslated(ctx, `${d.name}.${field}`, language);
}
