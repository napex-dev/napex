import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openSession } from '../testing/session.ts';

const dir = mkdtempSync(join(tmpdir(), 'napex-label-get-'));
const put = (path: string, body: string) => {
  mkdirSync(join(dir, path, '..'), { recursive: true });
  writeFileSync(join(dir, path), body);
};
const label = (name: string, value: string, language = 'en_US') => `<labels><fullName>${name}</fullName><language>${language}</language><value>${value}</value></labels>`;

put('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], namespace: 'own', sourceApiVersion: '68.0' }));
put('force-app/labels/CustomLabels.labels-meta.xml', `<CustomLabels>${label('Plain', 'mine')}${label('Translated', 'hi')}${label('Danish', 'hej', 'da')}</CustomLabels>`);
put('force-app/translations/es.translation-meta.xml', '<Translations><customLabels><label>hola</label><name>Translated</name></customLabels></Translations>');
const split = (name: string, value: string, language: string) => `<CustomLabel><fullName>${name}</fullName><language>${language}</language><value>${value}</value></CustomLabel>`;
put('force-app/labels/Split.label-meta.xml', split('Split', 'apart', 'en_US'));
put('force-app/labels/SplitDanish.label-meta.xml', split('SplitDanish', 'hej', 'da'));
const flags = { sources: [{ path: join(dir, 'pkg/src'), namespace: 'lib' }] };
put('pkg/src/labels/CustomLabels.labels-meta.xml', `<CustomLabels>${label('Theirs', 'theirs')}</CustomLabels>`);

const calls = {
  ownNamespace: `System.assertEquals('mine', Label.get('OWN', 'Plain'));`,
  split: `System.assertEquals('apart', Label.Split + Label.get('', 'Split').removeStart('apart'));`,
  splitNotWrittenInEnglish: `Label.translationExists('', 'SplitDanish', 'en_US');`,
  translatedInOwnLanguage: `System.assertEquals('hi', Label.get('', 'Translated', 'en_US'));`,
  translatedInAnother: `Label.get('', 'Translated', 'es');`,
  translationExistsOfTranslated: `Label.translationExists('', 'Translated', 'es');`,
  notWrittenInEnglish: `Label.translationExists('', 'Danish', 'en_US');`,
  anotherNamespace: `Label.get('lib', 'Theirs');`,
};
put('force-app/classes/LabelGetTest.cls', `@IsTest private class LabelGetTest {\n${Object.entries(calls).map(([name, body]) => `  @IsTest static void ${name}() { ${body} }`).join('\n')}\n}`);

describe('a label read by name', () => {
  it('reads what a recording pins down and stops on the rest', () => {
    const result = openSession({ folder: dir, flags }).run('LabelGetTest');
    expect(Object.fromEntries(result.methods.map((m) => [m.name, m.notImplemented ? 'Gap' : m.outcome]))).toEqual({
      ownNamespace: 'Pass',
      split: 'Pass',
      splitNotWrittenInEnglish: 'Gap',
      translatedInOwnLanguage: 'Pass',
      translatedInAnother: 'Gap',
      translationExistsOfTranslated: 'Gap',
      notWrittenInEnglish: 'Gap',
      anotherNamespace: 'Gap',
    });
  });
});
