import { describe, expect, it } from 'vitest';
import { schemaOf, put, type Files } from '../../test/source-folder.ts';

const alert = (name: string, template: string) =>
  `<alerts><fullName>${name}</fullName><protected>false</protected><recipients><type>creator</type></recipients><senderType>CurrentUser</senderType><template>${template}</template></alerts>`;

describe('email alerts of source', () => {
  it('lists the alerts of an object with whether each template is in source', () => {
    const root: Files = {};
    put(root, 'main/default/workflows/Widget__c.workflow-meta.xml', `<Workflow xmlns="http://soap.sforce.com/2006/04/metadata">${alert('Has_Template', 'Folder/Tmpl')}${alert('No_Template', 'Folder/Gone')}</Workflow>`);
    put(root, 'main/default/email/Folder/Tmpl.email-meta.xml', '<EmailTemplate xmlns="http://soap.sforce.com/2006/04/metadata"><name>Tmpl</name></EmailTemplate>');
    const widget = schemaOf(root).objects.find((o) => o.name === 'Widget__c');
    expect(widget?.emailAlerts).toEqual([
      { name: 'Has_Template', template: 'Folder/Tmpl', templateInSource: true },
      { name: 'No_Template', template: 'Folder/Gone', templateInSource: false },
    ]);
  });
});
