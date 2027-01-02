import { expect, it } from 'vitest';
import type { SObjectDescribe } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';

const entity: SObjectDescribe = {
  name: 'EntityDefinition',
  keyPrefix: '4ie',
  fields: [{ name: 'Id', type: 'id' }, ...['DurableId', 'QualifiedApiName', 'DeveloperName'].map((name) => ({ name, type: 'string' as const }))],
};

const located = (where: string) => JSON.stringify(orgRuntime({ objects: [entity] }).runAnonymous(`try { Database.getQueryLocator('SELECT QualifiedApiName FROM EntityDefinition WHERE ${where}'); } catch (QueryException e) { System.debug('refused ' + e.getMessage()); }`));

it('refuses a query locator of EntityDefinition whose text only names the word LIMIT', () => {
  expect(located("DeveloperName = \\'Limit\\'")).toContain('refused ');
});

it('stops at a query locator of EntityDefinition with LIMIT', () => {
  expect(located("DeveloperName = \\'Limit\\' LIMIT 1")).toContain('a query locator of EntityDefinition with LIMIT');
});
