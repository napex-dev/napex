// Describe labels for the running user: the source translation where there is one, else the platform's label in the user's language, else the master label of a custom object or field; what the platform's labels lack is a Gap (cases tests/Tst_TranslatedLabels, Tst_StandardLabelLanguages, Tst_Q90Describe).
import { NotImplementedError, labelledKind, labelledParent, type NativeContext, type ObjectTranslation, type SObjectDescribe } from '@napex/apex-model';
import { programOf } from '@napex/apex-model/host';
import { runningLanguage } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';

const MASTER_LANGUAGE = 'en_US';
const OWN_LABEL = /__(?!(?:share|history|feed|changeevent)$)[a-z]+$/i;
const CUSTOM_FIELD = /__(?!s$)[a-z]+$/i;

function platformLabels(ctx: NativeContext, d: SObjectDescribe, language: string): ObjectTranslation | undefined {
  const labels = programOf(ctx).standardLabels(language);
  if (!d.name.includes('__')) return labels?.objects[d.name];
  const kind = labelledKind(d.name, !!d.customSetting);
  return kind && labels?.customKinds[kind];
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
  if (OWN_LABEL.test(d.name)) return d[form];
  const label = platformLabels(ctx, d, language)?.[form] ?? untranslated(ctx, d.name, language);
  const parentName = labelledParent(d.name);
  if (!parentName) return label;
  const parent = ctx.sobject(parentName);
  if (!parent?.label || parent.translations?.[language]?.label !== undefined) return untranslated(ctx, d.name, language);
  return label.replace('{0}', () => parent.label!);
}

export function fieldLabel(ctx: NativeContext, d: SObjectDescribe, field: string, master: string | undefined): string | undefined {
  const language = runningLanguage(orgRun(ctx), ctx.loc);
  const own = d.translations?.[language]?.fields?.[field];
  if (own !== undefined) return own;
  if (language === MASTER_LANGUAGE || CUSTOM_FIELD.test(field)) return master;
  if (field === 'Name' && labelledKind(d.name, !!d.customSetting) === 'c') return master;
  return platformLabels(ctx, d, language)?.fields?.[field] ?? untranslated(ctx, `${d.name}.${field}`, language);
}
