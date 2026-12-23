import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openProject } from '@napex/project';

const NS = 'xmlns="http://soap.sforce.com/2006/04/metadata"';

function sfdx(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'napex-transl-'));
  const put = (path: string, body: string) => {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), body);
  };
  put('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
  for (const [path, body] of Object.entries(files)) put(path, body);
  return dir;
}

describe('object translations', () => {
  it('reads source format (a folder of field translations) and metadata API format, with the namespace tokens left out', () => {
    const dir = sfdx({
      'force-app/objectTranslations/Contact-de/Contact-de.objectTranslation-meta.xml': `<CustomObjectTranslation ${NS}><caseValues><plural>false</plural><value>Kontakt</value></caseValues><caseValues><plural>true</plural><value>Kontakte</value></caseValues></CustomObjectTranslation>`,
      'force-app/objectTranslations/Contact-de/WorkEmail__c.fieldTranslation-meta.xml': `<CustomFieldTranslation ${NS}><label>Dienst-E-Mail</label><name>WorkEmail__c</name></CustomFieldTranslation>`,
      'extra/objectTranslations/Contact-es.objectTranslation': `<CustomObjectTranslation ${NS}><fields><name>%%%NAMESPACE%%%Preferred_Email__c</name><label>Correo elegido</label></fields></CustomObjectTranslation>`,
    });
    const { schema } = openProject(dir, { sources: [{ path: join(dir, 'extra') }] });
    const translations = schema.sobject!('Contact')!.translations!;
    expect(translations.de).toEqual({ label: 'Kontakt', labelPlural: 'Kontakte', fields: { WorkEmail__c: 'Dienst-E-Mail' } });
    expect(translations.es!.fields).toEqual({ Preferred_Email__c: 'Correo elegido' });
  });

  it('keeps the labels a later folder does not give, in a language both hold', () => {
    const dir = sfdx({
      'force-app/objectTranslations/Contact-de/Contact-de.objectTranslation-meta.xml': `<CustomObjectTranslation ${NS}><caseValues><plural>false</plural><value>Kontakt</value></caseValues></CustomObjectTranslation>`,
      'force-app/objectTranslations/Contact-de/One__c.fieldTranslation-meta.xml': `<CustomFieldTranslation ${NS}><label>Eins</label><name>One__c</name></CustomFieldTranslation>`,
      'extra/objectTranslations/Contact-de.objectTranslation': `<CustomObjectTranslation ${NS}><caseValues><plural>true</plural><value>Kontakte</value></caseValues><fields><name>Two__c</name><label>Zwei</label></fields></CustomObjectTranslation>`,
    });
    const { schema } = openProject(dir, { sources: [{ path: join(dir, 'extra') }] });
    expect(schema.sobject!('Contact')!.translations!.de).toEqual({ label: 'Kontakt', labelPlural: 'Kontakte', fields: { One__c: 'Eins', Two__c: 'Zwei' } });
  });
});
