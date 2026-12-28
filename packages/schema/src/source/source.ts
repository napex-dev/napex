// Reads a schema from source-format metadata: only what was customized, so it is never complete and its standard objects are partial.
import type { ChildRelationship, CustomMetadataRecord, FieldSet } from '@napex/apex-model';
import { customMetadataUnder } from './custom-metadata.ts';
import { compact, type PicklistEntry, type SObjectSchema } from '../format.ts';
import { childFlag as flag, childText, childrenNamed, type XmlNode } from './xml.ts';
import type { SourceTree } from './source-tree.ts';
import { withRollupShapes } from '../rollups.ts';
import { orgSettingsOf, SETTINGS_TYPES, type SettingsFiles } from '../settings.ts';
import { qualify, qualifyPath } from '../layering/namespace.ts';
import { emailAlertsUnder } from '../automation/email-alerts.ts';
import { eventFlowsOf, eventProcessesOf, processesOf, recordFlowsOf } from '../automation/flows.ts';
import { flowDefinitionsUnder } from '../automation/flow-definitions.ts';
import { byNameLaterWins, type SourceRead, type Switchable, type SwitchedOff } from '../layering/layering.ts';
import { RECORD_TYPE_ID, VIEWED_DATES, locationParts } from './source-fields.ts';
import { addRecordType, applyObjectMeta, fieldFromXml, newObject, without } from './source-objects.ts';
import { acrossFolders, valueSetsSeenBy, type AcrossFolders } from '../layering/layer-files.ts';
import { duplicateRulesUnder, validationRulesIn } from '../automation/rules.ts';
import { leadConvertMappingsUnder } from '../automation/lead-convert-source.ts';
import { workflowFieldUpdatesUnder, workflowRulesUnder, workflowTasksUnder } from '../automation/workflow-source.ts';
import { entitlementProcessesUnder, entryRulesUnder } from '../automation/entry-rules.ts';
import { sharingRulesUnder } from '../automation/sharing-rules.ts';
import { objectTranslationsUnder } from './translations.ts';

const OBJECT_COMPONENTS = new Set(['fields', 'fieldSets', 'validationRules', 'recordTypes', 'listViews', 'webLinks', 'compactLayouts', 'businessProcesses', 'sharingReasons', 'indexes']);

export function sourceObjectNames(tree: SourceTree, namespace?: string): string[] {
  return tree.objects().filter((o) => o.name !== 'Activity').map((o) => qualify(namespace, o.name));
}

export function schemaFromSource(tree: SourceTree, namespace?: string, across: AcrossFolders = acrossFolders([{ tree, namespace }])): SourceRead {
  if (!tree.exists) throw new Error(`no such folder: ${tree.root}`);
  const switchedOff = new Map<string, Partial<Record<Switchable, string[]>>>();
  const off: SwitchedOff = (object, kind, name) => {
    const of = switchedOff.get(object) ?? {};
    switchedOff.set(object, of);
    (of[kind] ??= []).push(name);
  };
  const objectFiles = new Set<string>();
  const valueSets = valueSetsSeenBy(across, namespace);

  const objects = new Map<string, SObjectSchema>();
  const children: { parent: string; relationship: ChildRelationship }[] = [];
  const addField = (obj: SObjectSchema, xml: XmlNode) => {
    const tracked = childText(xml, 'trackHistory') === 'true' && childText(xml, 'fullName');
    if (tracked) obj.trackedFields = [...new Set([...(obj.trackedFields ?? []), qualify(namespace, tracked)])];
    if (!childText(xml, 'type')) return;
    const field = fieldFromXml(xml, obj.name, valueSets, namespace);
    const parts = locationParts(field);
    obj.fields = [...obj.fields.filter((f) => f.name !== field.name && !parts.some((p) => p.name === f.name)), parts.length ? compact({ ...field, scale: undefined }) : field, ...parts];
    if (childText(xml, 'trackHistory') === 'true') obj.history = true;
    const childName = childText(xml, 'relationshipName');
    const parent = field.referenceTo?.[0];
    if (childName && parent) {
      const relationship = compact({ childSObject: obj.name === 'Activity' ? 'LookedUpFromActivity' : obj.name, field: field.name, relationshipName: field.custom ? qualify(namespace, `${childName}__r`) : childName, cascadeDelete: field.cascadeDelete, restrictedDelete: field.restrictedDelete } as ChildRelationship);
      children.push({ parent, relationship });
    }
  };
  const addFieldSet = (obj: SObjectSchema, fs: XmlNode, fileName: string) => {
    const fsName = childText(fs, 'fullName') ?? fileName;
    const description = childText(fs, 'description');
    const set: FieldSet = {
      name: fsName,
      ...(namespace && { namespace }),
      label: childText(fs, 'label') ?? fsName,
      ...(description !== undefined && { description }),
      fields: childrenNamed(fs, 'displayedFields').map((f) => ({ field: qualifyPath(namespace, childText(f, 'field')) ?? '', required: flag(f, 'isRequired') })),
    };
    obj.fieldSets = [...(obj.fieldSets ?? []).filter((s) => s.name !== fsName), set];
  };
  const dropUntracked = (obj: SObjectSchema, own: XmlNode) => {
    if (childText(own, 'enableHistory') === 'false') delete obj.trackedFields;
  };
  for (const source of tree.objects()) {
    const objName = qualify(namespace, source.name);
    const obj = objects.get(objName) ?? newObject(objName);
    objects.set(objName, obj);
    if (across.tabbedObjects.has(objName.toLowerCase())) {
      obj.tabbed = true;
      obj.fields = [...obj.fields, ...VIEWED_DATES.filter((v) => !obj.fields.some((f) => f.name === v.name)).map((f) => ({ ...f }))];
    }
    if (source.retrieved) {
      const xml = source.retrieved.xml();
      applyObjectMeta(obj, xml);
      if (xml.children.some((c) => !OBJECT_COMPONENTS.has(c.name))) objectFiles.add(objName);
      for (const f of childrenNamed(xml, 'fields')) addField(obj, f);
      for (const rt of childrenNamed(xml, 'recordTypes')) addRecordType(obj, rt, childText(rt, 'fullName') ?? '');
      for (const fs of childrenNamed(xml, 'fieldSets')) addFieldSet(obj, fs, '');
      dropUntracked(obj, xml);
      continue;
    }
    if (source.meta) {
      const xml = source.meta.xml();
      applyObjectMeta(obj, xml);
      objectFiles.add(objName);
      for (const f of childrenNamed(xml, 'fields')) addField(obj, f);
      for (const rt of childrenNamed(xml, 'recordTypes')) addRecordType(obj, rt, childText(rt, 'fullName') ?? '');
    }
    const reasons = source.sharingReasons.map((file): PicklistEntry => ({ value: qualify(namespace, file.name), label: childText(file.xml(), 'label') ?? file.name, active: true }));
    if (reasons.length) obj.sharingReasons = [...(obj.sharingReasons ?? []), ...reasons];
    for (const file of source.fields) addField(obj, file.xml());
    for (const file of source.recordTypes) {
      const rt = file.xml();
      addRecordType(obj, rt, childText(rt, 'fullName') ?? file.name);
    }
    for (const file of source.fieldSets) addFieldSet(obj, file.xml(), file.name);
    if (source.meta) dropUntracked(obj, source.meta.xml());
    const validationRules = byNameLaterWins(obj.validationRules, validationRulesIn(source.validationRules, namespace, (rule) => off(objName, 'validationRules', rule)));
    if (validationRules.length) obj.validationRules = validationRules;
  }
  const assign = (name: string, facts: Partial<SObjectSchema>) => {
    const obj = objects.get(name) ?? newObject(name);
    objects.set(name, Object.assign(obj, facts));
  };
  for (const [name, rules] of duplicateRulesUnder(tree, namespace, off)) assign(name, rules);
  for (const [name, workflowRules] of workflowRulesUnder(tree, namespace, off)) assign(name, { workflowRules });
  for (const [name, workflowFieldUpdates] of workflowFieldUpdatesUnder(tree, namespace)) assign(name, { workflowFieldUpdates });
  for (const [name, workflowTasks] of workflowTasksUnder(tree, namespace)) assign(name, { workflowTasks });
  for (const [name, rules] of entryRulesUnder(tree, namespace, off)) assign(name, rules);
  for (const [name, entitlementProcesses] of entitlementProcessesUnder(tree, namespace, off)) assign(name, { entitlementProcesses });

  const mappings = leadConvertMappingsUnder(tree);
  if (mappings.length) {
    const lead = objects.get('Lead') ?? newObject('Lead');
    objects.set('Lead', Object.assign(lead, { leadConvertMappings: [...(lead.leadConvertMappings ?? []), ...mappings] }));
  }

  const flows = flowDefinitionsUnder(tree, namespace);
  for (const [name, recordFlows] of recordFlowsOf(flows, namespace)) assign(name, { recordFlows });
  for (const [name, processes] of processesOf(flows, namespace)) assign(name, { processes });
  for (const [name, eventProcesses] of eventProcessesOf(flows, namespace)) assign(name, { eventProcesses });
  for (const [name, eventFlows] of eventFlowsOf(flows, namespace)) assign(name, { eventFlows });

  for (const [name, translations] of objectTranslationsUnder(tree, namespace)) {
    const obj = objects.get(name) ?? newObject(name);
    objects.set(name, Object.assign(obj, { translations: { ...obj.translations, ...translations } }));
  }

  for (const [name, sharingRules] of sharingRulesUnder(tree, namespace)) assign(name, { sharingRules });

  for (const [name, emailAlerts] of emailAlertsUnder(tree, namespace, across.emailTemplates)) assign(name, { emailAlerts });

  const unlabelledRecords = new Set<CustomMetadataRecord>();
  const customMetadata = customMetadataUnder(tree, namespace, unlabelledRecords);

  const activity = objects.get('Activity');
  if (activity) {
    for (const name of ['Task', 'Event', 'LookedUpFromActivity']) {
      const obj = objects.get(name) ?? newObject(name);
      objects.set(name, obj);
      const own = new Set(obj.fields.map((f) => f.name));
      obj.fields = [...obj.fields, ...activity.fields.filter((f) => !own.has(f.name)).map((f) => ({ ...f }))];
    }
    objects.delete('Activity');
  }
  withRollupShapes([...objects.values()]);
  for (const obj of objects.values()) {
    if (/__e$/i.test(obj.name)) obj.fields = obj.fields.map((f) => without(f, 'updateable'));
    if (/__mdt$/i.test(obj.name)) obj.fields = obj.fields.map((f) => without(f, 'updateable', 'createable'));
    if (obj.recordTypes?.length && !obj.fields.some((f) => f.name === 'RecordTypeId')) obj.fields = [...obj.fields, RECORD_TYPE_ID];
  }

  for (const { parent, relationship } of children) {
    const obj = objects.get(parent) ?? { ...newObject(parent), partial: true as const };
    objects.set(parent, obj);
    obj.childRelationships = [...(obj.childRelationships ?? []).filter((r) => r.relationshipName !== relationship.relationshipName), relationship];
  }
  for (const obj of objects.values()) {
    if (obj.childRelationships) obj.childRelationships = [...obj.childRelationships].sort((a, b) => `${a.childSObject}.${a.field}`.localeCompare(`${b.childSObject}.${b.field}`));
    obj.fields = [...obj.fields].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    if (obj.recordTypes) obj.recordTypes = [...obj.recordTypes].sort((a, b) => a.developerName.localeCompare(b.developerName));
  }
  const settingsFiles: SettingsFiles = {};
  for (const file of tree.files('settings')) {
    const type = SETTINGS_TYPES.find((t) => t === file.name);
    if (type) settingsFiles[type] = file.text();
  }
  const all = [...objects.values()];
  if (namespace) {
    for (const [type, records] of customMetadata) {
      const relationships = objects.get(type)?.fields.filter((f) => f.type === 'string' && f.referenceTo?.length) ?? [];
      for (const record of records) {
        for (const f of relationships) {
          const held = record[f.name];
          const own = typeof held === 'string' ? qualify(namespace, held) : undefined;
          if (own && objects.has(own)) record[f.name] = own;
        }
      }
    }
  }
  const flowNames = [...flows.values()].map((f) => f.name);
  return { from: { source: tree.root }, complete: false, objects: all, customMetadata, unlabelledRecords, settings: orgSettingsOf(all, settingsFiles), switchedOff, flowNames, objectFiles, ...(namespace && { namespace }) };
}
