import { describe, expect, it } from 'vitest';
import { memoryTree, sourceObjectNames } from '@napex/mirror';
import { qualify, qualifyFormula, qualifyPath } from '../src/namespace.ts';
import { mirrorOf, put, xmlns, type Files } from './source-folder.ts';

describe('qualify', () => {
  it('adds the namespace to a bare custom name only', () => {
    expect(qualify('npe01', 'Opp__c')).toBe('npe01__Opp__c');
    expect(qualify('npe01', 'Opp__r')).toBe('npe01__Opp__r');
    expect(qualify('npe01', 'Setting__mdt')).toBe('npe01__Setting__mdt');
    expect(qualify('npe01', 'Opp_Stage__c')).toBe('npe01__Opp_Stage__c');
    expect(qualify('npe01', 'other__Opp__c')).toBe('other__Opp__c');
    expect(qualify('npe01', 'Account')).toBe('Account');
    expect(qualify('npe01', 'OwnerId')).toBe('OwnerId');
    expect(qualify(undefined, 'Opp__c')).toBe('Opp__c');
  });

  it('qualifies each part of a path', () => {
    expect(qualifyPath('npe01', 'Child__c.Parent__c')).toBe('npe01__Child__c.npe01__Parent__c');
    expect(qualifyPath('npe01', 'Account')).toBe('Account');
    expect(qualifyPath('npe01', undefined)).toBeUndefined();
  });

  it('qualifies the bare names in a formula and leaves the rest', () => {
    expect(qualifyFormula('npe01', 'Price__c * IF(Opp__r.Amount__c > 0, 1, other__Rate__c) & "Note__c"')).toBe(
      'npe01__Price__c * IF(npe01__Opp__r.npe01__Amount__c > 0, 1, other__Rate__c) & "npe01__Note__c"',
    );
    expect(qualifyFormula('npe01', undefined)).toBeUndefined();
  });
});

describe('mirrorFromSource of a package', () => {
  const root: Files = {};
  const objects = 'src/objects';
  put(root, `${objects}/Payment__c/Payment__c.object-meta.xml`, `<CustomObject ${xmlns}><label>Payment</label><nameField><label>Name</label><type>Text</type></nameField></CustomObject>`);
  put(root, `${objects}/Payment__c/fields/Opportunity__c.field-meta.xml`, `<CustomField ${xmlns}><fullName>Opportunity__c</fullName><label>Opp</label><referenceTo>Opportunity</referenceTo><relationshipName>Payments</relationshipName><type>Lookup</type></CustomField>`);
  put(root, `${objects}/Payment__c/fields/Batch__c.field-meta.xml`, `<CustomField ${xmlns}><fullName>Batch__c</fullName><label>Batch</label><referenceTo>Batch__c</referenceTo><relationshipName>Payments</relationshipName><type>Lookup</type></CustomField>`);
  put(root, `${objects}/Payment__c/fields/Doubled__c.field-meta.xml`, `<CustomField ${xmlns}><fullName>Doubled__c</fullName><formula>Amount__c * 2</formula><label>Doubled</label><precision>18</precision><scale>2</scale><type>Currency</type></CustomField>`);
  put(root, `${objects}/Batch__c/Batch__c.object-meta.xml`, `<CustomObject ${xmlns}><label>Batch</label><nameField><label>Name</label><type>Text</type></nameField></CustomObject>`);
  put(root, `${objects}/Opportunity/fields/Paid__c.field-meta.xml`, `<CustomField ${xmlns}><fullName>Paid__c</fullName><label>Paid</label><type>Checkbox</type></CustomField>`);
  put(root, 'src/customMetadata/Setting.Default.md-meta.xml', `<CustomMetadata ${xmlns} xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema"><label>Default</label><values><field>Limit__c</field><value xsi:type="xsd:double">5</value></values></CustomMetadata>`);

  it('names objects and fields as the org does once the package is installed', () => {
    const m = mirrorOf(root, 'npe01');
    expect(m.objects.map((o) => o.name).sort()).toEqual(['Opportunity', 'npe01__Batch__c', 'npe01__Payment__c']);
    const payment = m.objects.find((o) => o.name === 'npe01__Payment__c')!;
    expect(payment.custom).toBe(true);
    const opp = payment.fields.find((f) => f.name === 'npe01__Opportunity__c')!;
    // A standard parent keeps its name; the field and its relationship take the namespace.
    expect(opp).toMatchObject({ referenceTo: ['Opportunity'], relationshipName: 'npe01__Opportunity__r' });
    expect(payment.fields.find((f) => f.name === 'npe01__Batch__c')).toMatchObject({ referenceTo: ['npe01__Batch__c'] });
    expect(payment.fields.find((f) => f.name === 'npe01__Doubled__c')!.formula).toBe('npe01__Amount__c * 2');
    expect(payment.fields.some((f) => f.name === 'Opportunity__c')).toBe(false);
  });

  it('adds a package field on a standard object under the namespace, and the child relationship to its parent', () => {
    const m = mirrorOf(root, 'npe01');
    const opp = m.objects.find((o) => o.name === 'Opportunity')!;
    expect(opp.fields.map((f) => f.name)).toContain('npe01__Paid__c');
    expect(opp.childRelationships).toEqual([expect.objectContaining({ childSObject: 'npe01__Payment__c', field: 'npe01__Opportunity__c', relationshipName: 'npe01__Payments__r' })]);
  });

  it('names a custom metadata type and its record values with the namespace', () => {
    const m = mirrorOf(root, 'npe01');
    expect([...m.customMetadata.keys()]).toEqual(['npe01__Setting__mdt']);
    expect(m.customMetadata.get('npe01__Setting__mdt')![0]).toMatchObject({ DeveloperName: 'Default', npe01__Limit__c: 5 });
  });

  it('keeps the bare names without a namespace, and lists object names the same way', () => {
    expect(mirrorOf(root).objects.map((o) => o.name).sort()).toEqual(['Batch__c', 'Opportunity', 'Payment__c']);
    expect(sourceObjectNames(memoryTree(root), 'npe01').sort()).toEqual(['npe01__Batch__c', 'npe01__Payment__c', 'Opportunity'].sort());
    expect(sourceObjectNames(memoryTree(root)).sort()).toEqual(['Batch__c', 'Opportunity', 'Payment__c']);
  });
});
