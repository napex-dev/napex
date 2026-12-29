// Checker: declarations — the properties each annotation has, and the type of each (hunt annotation-properties).

export type PropertyType = 'BOOLEAN' | 'STRING';

export interface AnnotationTable {
  annotation: string;
  properties: ReadonlyMap<string, { name: string; type: PropertyType }>;
}

function table(annotation: string, booleans: string, strings = ''): [string, AnnotationTable] {
  const of = (names: string, type: PropertyType) => names.split(' ').filter(Boolean).map((name) => [name.toLowerCase(), { name, type }] as const);
  return [annotation.toLowerCase(), { annotation, properties: new Map([...of(booleans, 'BOOLEAN'), ...of(strings, 'STRING')]) }];
}

export const ANNOTATION_TABLES: ReadonlyMap<string, AnnotationTable> = new Map([
  table('IsTest', 'SeeAllData OnInstall isParallel critical', 'testFor'),
  table('TestSetup', 'OnInstall'),
  table('Future', 'callout', 'limits'),
  table('RemoteAction', 'callout'),
  table('AuraEnabled', 'cacheable continuation', 'scope'),
  table('InvocableMethod', 'callout', 'label description category iconName configurationEditor capabilityType'),
  table('InvocableVariable', 'required', 'label description placeholderText defaultValue'),
  table('RestResource', '', 'urlMapping'),
  table('HttpGet', '', 'urlMapping'),
  table('HttpPost', ''),
  table('HttpPut', ''),
  table('HttpPatch', ''),
  table('HttpDelete', ''),
  table('ReadOnly', ''),
  table('TestVisible', ''),
  table('NamespaceAccessible', ''),
  table('Deprecated', ''),
  table('SuppressWarnings', '', 'value'),
  table('JsonAccess', '', 'serializable deserializable'),
]);
