import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { openScratchOrg } from '../packages/conformance/src/scratch-orgs/scratch-org.ts';
import { DEFAULT_VARIANT } from '../packages/conformance/src/scratch-orgs/variants.ts';
import { STANDARD_DIR, apexChildrenFile, openStandardSchema } from '../packages/schema/src/index.ts';
import type { FieldSchema } from '../packages/apex/model/src/index.ts';
import { connectOrg } from '../packages/conformance/src/scratch-orgs/connection.ts';

const BATCH = 100;
const PARENTS_OF_DESCRIBED_FIELDS = ['Account', 'Contact', 'Opportunity'];
const DESCRIBED_FIELDS = ['ActivityRecurrence2', 'ActivityRecurrence2Exception', 'CollabDocumentMetricRecord', 'CollabTemplateMetricRecord', 'CollabUserEngmtRecordLink', 'FileBasedDataImport'];

const [org, variant = DEFAULT_VARIANT] = process.argv.slice(2);
if (!org) {
  console.error('usage: node --experimental-transform-types scripts/build-apex-children.ts <scratch-org-alias> [variant]');
  process.exit(2);
}

await openScratchOrg(org);
const { apiVersion, rest } = await connectOrg(org);
const names = openStandardSchema(apiVersion, variant).sobjectNames();

interface Child {
  childSObject: string;
  field: string;
}
const restChildren = new Map<string, Set<string>>();
for (let i = 0; i < names.length; i += 25) {
  const res = (await rest('/composite/batch', { batchRequests: names.slice(i, i + 25).map((n) => ({ method: 'GET', url: `v${apiVersion}/sobjects/${n}/describe` })) })) as { results: { statusCode: number; result: { name: string; childRelationships: Child[] } }[] };
  for (const { statusCode, result: d } of res.results) {
    if (statusCode === 200) restChildren.set(d.name, new Set(d.childRelationships.map((c) => `${c.childSObject}.${c.field}`)));
  }
}

const script = (batch: readonly string[]) => `Map<String, Schema.SObjectType> all = Schema.getGlobalDescribe();
for (String n : new List<String>{ ${batch.map((n) => `'${n}'`).join(',')} }) {
  List<String> found = new List<String>();
  for (Schema.ChildRelationship c : all.get(n).getDescribe().getChildRelationships()) {
    List<String> referenceTo = new List<String>();
    for (Schema.SObjectType t : c.getJunctionReferenceTo()) referenceTo.add(String.valueOf(t));
    found.add(String.join(new List<String>{ String.valueOf(c.getChildSObject()), String.valueOf(c.getField()), c.getRelationshipName() == null ? '' : c.getRelationshipName(), c.isCascadeDelete() ? '1' : '', c.isRestrictedDelete() ? '1' : '', String.join(c.getJunctionIdListNames(), '+'), String.join(referenceTo, '+') }, ' '));
  }
  System.debug('children;' + n + ';' + String.join(found, ','));
}`;

const hidden: Record<string, unknown[]> = {};
const scripts = mkdtempSync(join(tmpdir(), 'napex-children-'));
for (let i = 0; i < names.length; i += BATCH) {
  const batch = names.slice(i, i + BATCH).filter((n) => restChildren.has(n));
  writeFileSync(join(scripts, 'children.apex'), script(batch));
  const run = JSON.parse(execFileSync('sf', ['apex', 'run', '-o', org, '-f', join(scripts, 'children.apex'), '--json'], { encoding: 'utf8', maxBuffer: 1 << 29 })) as { result: { logs: string } };
  const lines = [...run.result.logs.matchAll(/\|DEBUG\|children;(\w+);(.*)$/gm)];
  if (lines.length !== batch.length) throw new Error(`the log holds the children of ${lines.length} of ${batch.length} objects`);
  for (const [, object, list] of lines) {
    const listed = restChildren.get(object!)!;
    const unlisted = list!.split(',').filter(Boolean).flatMap((entry) => {
      const [childSObject, field, relationshipName, cascade, restricted, idLists, referenceTo] = entry.split(' ') as [string, string, string, string, string, string, string];
      if (childSObject.includes('__') || field.includes('__') || listed.has(`${childSObject}.${field}`)) return [];
      return [{ childSObject, field, ...(relationshipName && { relationshipName }), ...(cascade && { cascadeDelete: true }), ...(restricted && { restrictedDelete: true }), ...(idLists && { junctionIdListNames: idLists.split('+') }), ...(referenceTo && { junctionReferenceTo: referenceTo.split('+') }) }];
    });
    if (unlisted.length || !list) hidden[object!] = unlisted;
  }
}
const known = new Set(names.map((n) => n.toLowerCase()));
const parents = new Map<string, string>();
for (const [object, list] of Object.entries(hidden)) {
  for (const { childSObject } of list as Child[]) if (!known.has(childSObject.toLowerCase()) && !parents.has(childSObject)) parents.set(childSObject, object);
}

writeFileSync(join(scripts, 'objects.apex'), `Map<String, Schema.SObjectType> all = Schema.getGlobalDescribe();
Set<String> wanted = new Set<String>{ ${[...parents.keys()].map((n) => `'${n}'`).join(',')} };
for (String parent : new List<String>{ ${[...new Set(parents.values())].map((n) => `'${n}'`).join(',')} }) {
  for (Schema.ChildRelationship c : all.get(parent).getDescribe().getChildRelationships()) {
    Schema.SObjectType t = c.getChildSObject();
    if (!wanted.remove(String.valueOf(t))) continue;
    Schema.DescribeSObjectResult d = t.getDescribe();
    System.debug('object;' + String.join(new List<String>{ d.getName(), String.valueOf(all.containsKey(d.getName().toLowerCase())), d.getKeyPrefix() == null ? '' : d.getKeyPrefix(), d.getLabel(), d.getLabelPlural(), String.valueOf(d.isQueryable()), String.valueOf(d.isCreateable()), String.valueOf(d.isUpdateable()), String.valueOf(d.isDeletable()), String.valueOf(d.isSearchable()), String.valueOf(d.isFeedEnabled()), String.valueOf(d.isAccessible() || d.isUndeletable() || d.isMergeable() || d.isCustom() || d.isCustomSetting()) }, ';'));
  }
}`);
const described = JSON.parse(execFileSync('sf', ['apex', 'run', '-o', org, '-f', join(scripts, 'objects.apex'), '--json'], { encoding: 'utf8', maxBuffer: 1 << 29 })) as { result: { logs: string } };
const objects = [...described.result.logs.matchAll(/\|DEBUG\|object;(.*)$/gm)].map(([, line]) => {
  const [name, listed, keyPrefix, label, labelPlural, queryable, createable, updateable, deletable, searchable, feeds, other] = line!.split(';') as [string, string, string, string, string, string, string, string, string, string, string, string];
  if (listed !== 'false' || other !== 'false') throw new Error(`${name} is listed, accessible or has a flag no object outside the schema had before`);
  const flags = Object.entries({ queryable, createable, updateable, deletable, searchable }).filter(([, v]) => v === 'true');
  return { name, label, labelPlural, ...(keyPrefix && { keyPrefix }), ...Object.fromEntries(flags.map(([f]) => [f, true])), feedEnabled: feeds === 'true', partial: true, partialChildren: true, describedOnly: true, fields: [] as FieldSchema[] };
});
if (objects.length !== parents.size) throw new Error(`the log describes ${objects.length} of ${parents.size} objects outside the schema`);

writeFileSync(join(scripts, 'fields.apex'), `Set<String> wanted = new Set<String>{ ${DESCRIBED_FIELDS.map((n) => `'${n}'`).join(',')} };
Set<String> seen = new Set<String>();
for (Schema.SObjectType parent : new List<Schema.SObjectType>{ ${PARENTS_OF_DESCRIBED_FIELDS.map((n) => `${n}.SObjectType`).join(', ')} }) {
  for (Schema.ChildRelationship c : parent.getDescribe().getChildRelationships()) {
    String child = String.valueOf(c.getChildSObject());
    if (!wanted.contains(child) || !seen.add(child + '.' + c.getField())) continue;
    Schema.DescribeFieldResult d = c.getField().getDescribe();
    List<String> referenceTo = new List<String>();
    for (Schema.SObjectType t : d.getReferenceTo()) {
      if (!String.valueOf(t).contains('__')) referenceTo.add(String.valueOf(t));
    }
    Boolean other = d.isAccessible() || d.isCreateable() || d.isUpdateable() || d.isPermissionable() || d.isCascadeDelete() || d.isCustom() || d.isNameField() || d.isRestrictedPicklist() || d.isExternalId() || d.isUnique() || d.isCaseSensitive() || d.isAutoNumber() || d.isCalculated() || d.isDefaultedOnCreate() || d.isIdLookup() || d.isEncrypted() || d.isDeprecatedAndHidden() || !d.isFilterable() || !d.isSortable() || !d.isGroupable() || !d.isNillable() || d.getType() != Schema.DisplayType.REFERENCE || d.getLength() != 18 || d.getInlineHelpText() != null || d.getCompoundFieldName() != null || d.getDefaultValue() != null || d.getDefaultValueFormula() != null;
    System.debug('field;' + String.join(new List<String>{ child, d.getName(), d.getLabel(), d.getRelationshipName(), String.valueOf(d.isNamePointing()), String.valueOf(other), String.join(referenceTo, ',') }, ';'));
  }
}`);
const fieldRun = JSON.parse(execFileSync('sf', ['apex', 'run', '-o', org, '-f', join(scripts, 'fields.apex'), '--json'], { encoding: 'utf8', maxBuffer: 1 << 29 })) as { result: { logs: string } };
for (const [, line] of fieldRun.result.logs.matchAll(/\|DEBUG\|field;(.*)$/gm)) {
  const [child, name, label, relationshipName, namePointing, other, referenceTo] = line!.split(';') as [string, string, string, string, string, string, string];
  if (other !== 'false') throw new Error(`${child}.${name} answers a flag no field of an object outside the global describe had before`);
  const object = objects.find((o) => o.name === child)!;
  object.fields.push({ name, label, type: 'reference', nillable: true, ...(namePointing === 'true' && { namePointing: true }), relationshipName, referenceTo: referenceTo.split(',') });
}
const undescribed = DESCRIBED_FIELDS.filter((n) => !objects.find((o) => o.name === n)?.fields.length);
if (undescribed.length) throw new Error(`the log describes no field of ${undescribed.join(', ')}`);
for (const o of objects) o.fields.sort((a, b) => a.name.localeCompare(b.name));
rmSync(scripts, { recursive: true });
writeFileSync(join(STANDARD_DIR, apexChildrenFile(apiVersion, variant)), gzipSync(JSON.stringify({ children: hidden, objects: objects.sort((a, b) => a.name.localeCompare(b.name)) }), { level: 9 }));
console.log(`${variant} v${apiVersion}: ${Object.values(hidden).flat().length} child relationships that only Apex lists, and the standard objects it lists none for, ${Object.keys(hidden).length} objects in all; ${objects.length} objects it only describes`);
