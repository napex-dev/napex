import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openStandardSchema } from './standard.ts';
import { readStandardLabels, standardLabelsOf, writeStandardLabels, type LabelledObject } from './standard-labels.ts';

const object = (name: string, label: string, fields: Record<string, string>, customSetting = false): LabelledObject => ({ name, label, labelPlural: label, customSetting, fields });

describe('the labels of the standard objects in a language', () => {
  it('joins the fields the org variants give one object', () => {
    const { objects } = standardLabelsOf([object('Account', 'Cuenta', { Name: 'Nombre' }), object('Account', 'Cuenta', { IsPersonAccount: 'Personal', Own__c: 'Own' })]);
    expect(objects).toEqual({ Account: { label: 'Cuenta', labelPlural: 'Cuenta', fields: { IsPersonAccount: 'Personal', Name: 'Nombre' } } });
  });

  it('refuses two labels for one object or field', () => {
    expect(() => standardLabelsOf([object('Account', 'Cuenta', {}), object('Account', 'Compte', {})])).toThrow('two labels of Account');
    expect(() => standardLabelsOf([object('Account', 'Cuenta', { Name: 'a' }), object('Account', 'Cuenta', { Name: 'b' })])).toThrow('two labels of Account.Name');
  });

  it('keeps of custom objects only what every one of a kind shares', () => {
    const { objects, customKinds } = standardLabelsOf([
      object('A__c', 'A', { Id: 'Registro', Name: 'A Name' }),
      object('B__c', 'B', { Id: 'Registro', Name: 'B Name' }),
      object('A__Share', 'Compartir: A', { RowCause: 'Causa' }),
      object('B__Share', 'Compartir: B', { RowCause: 'Causa' }),
      object('A__ChangeEvent', 'Cambiar evento: A', { Name: '<Entity>' }),
      object('S__c', 'S', { Name: 'Nombre' }, true),
    ]);
    expect(objects).toEqual({});
    expect(customKinds).toEqual({
      c: { fields: { Id: 'Registro' } },
      customSetting: { fields: { Name: 'Nombre' } },
      share: { label: 'Compartir: {0}', labelPlural: 'Compartir: {0}', fields: { RowCause: 'Causa' } },
    });
  });

  it('reads back what it wrote, and nothing for a language it lacks', () => {
    const dir = mkdtempSync(join(tmpdir(), 'napex-labels-'));
    const labels = standardLabelsOf([object('Account', 'Cuenta', { Name: 'Nombre' })]);
    writeStandardLabels('68.0', 'es', labels, dir);
    expect(readStandardLabels('68.0', 'es', dir)).toEqual(labels);
    expect(readStandardLabels('68.0', 'da', dir)).toBeUndefined();
  });

  it('is committed for the languages of an org, with the objects of every variant', () => {
    const store = openStandardSchema('68.0');
    for (const language of ['da', 'de', 'es', 'es_MX', 'fi', 'fr', 'it', 'ja', 'ko', 'nl_NL', 'no', 'pt_BR', 'ru', 'sv', 'th', 'zh_CN', 'zh_TW']) {
      const { objects } = store.standardLabels(language)!;
      for (const name of ['Account', 'AccountContactRelation', 'Network']) expect(objects[name]?.label, `${language} ${name}`).toBeTruthy();
      expect(objects.Account!.fields!.IsPersonAccount, language).toBeTruthy();
    }
    expect(store.standardLabels('en_GB')).toBeUndefined();
  });
});
