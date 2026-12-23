// Builds a mirror from Metadata API source files (sfdx source format): every
// objects/, customMetadata/, globalValueSets/, duplicateRules/ and matchingRules/ folder under the given path.
//
// Source holds what was customized, not the whole org: a standard object
// shows only its declared fields, and standard objects that were never
// customized are missing. So a source mirror is never complete, and standard
// objects in it are partial.

import type { ChildRelationship, FieldSet } from '@napex/plugin-api';
import { customMetadataUnder } from './custom-metadata.ts';
import { compact, type SObjectSchema } from './format.ts';
import { childFlag as flag, childText, childrenNamed, type XmlNode } from './xml.ts';
import type { SourceTree } from './source-tree.ts';
import { withRollupShapes } from './rollups.ts';
import { orgSettingsOf, SETTINGS_TYPES, type SettingsFiles } from './settings.ts';
import { qualify, qualifyPath } from './namespace.ts';
import { emailAlertsUnder } from './email-alerts.ts';
import { recordFlowsOf } from './flows.ts';
import { flowDefinitionsUnder } from './flow-definitions.ts';
import { byNameLaterWins, type SourceRead, type Switchable, type SwitchedOff } from './layering.ts';
import { RECORD_TYPE_ID, locationParts } from './source-fields.ts';
import { addRecordType, applyObjectMeta, fieldFromXml, newObject, without } from './source-objects.ts';
import { acrossFolders, valueSetsSeenBy, type AcrossFolders } from './layer-files.ts';
import { duplicateRulesUnder, validationRulesIn } from './rules.ts';
import { leadConvertMappingsUnder } from './lead-convert-source.ts';
import { workflowFieldUpdatesUnder, workflowRulesUnder, workflowTasksUnder } from './workflow-source.ts';
import { sharingRulesUnder } from './sharing-rules.ts';
import { objectTranslationsUnder } from './translations.ts';

/** The elements of a `.object` file that are components of their own. */
const OBJECT_COMPONENTS = new Set(['fields', 'fieldSets', 'validationRules', 'recordTypes', 'listViews', 'webLinks', 'compactLayouts', 'businessProcesses', 'sharingReasons', 'indexes']);

/** The names of the objects of every objects/ folder of the tree: custom objects, metadata types, events. A package's carry its `namespace`. */
export function sourceObjectNames(tree: SourceTree, namespace?: string): string[] {
  // Activity holds the fields Task and Event share; it is no SObject type.
  return tree.objects().filter((o) => o.name !== 'Activity').map((o) => qualify(namespace, o.name));
}

/**
 * The mirror of a folder of source. A package's source names its objects and fields without the namespace the org gives them,
 * so with the package's `namespace` they are named as the org names them (`Household__c` as `npo02__Household__c`).
 * `across` holds what the folder may name of the other folders deployed with it.
 */
export function mirrorFromSource(tree: SourceTree, namespace?: string, across: AcrossFolders = acrossFolders([{ tree, namespace }])): SourceRead {
  if (!tree.exists) throw new Error(`no such folder: ${tree.root}`);
  const switchedOff = new Map<string, Partial<Record<Switchable, string[]>>>();
  const off: SwitchedOff = (object, kind, name) => {
    const of = switchedOff.get(object) ?? {};
    switchedOff.set(object, of);
    (of[kind] ??= []).push(name);
  };
  const objectFiles = new Set<string>();
  const valueSets = valueSetsSeenBy(across, namespace);

  // An object may be split over several package folders: merge them by name.
  const objects = new Map<string, SObjectSchema>();
  /** Lookups by parent object: the child relationships the parents get. */
  const children: { parent: string; relationship: ChildRelationship }[] = [];
  /** A field of an object, from its `<fields>` or its `.field-meta.xml`. */
  const addField = (obj: SObjectSchema, xml: XmlNode) => {
    // Read before the type: a standard field's file may state none.
    const tracked = childText(xml, 'trackHistory') === 'true' && childText(xml, 'fullName');
    if (tracked) obj.trackedFields = [...new Set([...(obj.trackedFields ?? []), qualify(namespace, tracked)])];
    // A customized standard field declares no type; its schema is not in source.
    if (!childText(xml, 'type')) return;
    const field = fieldFromXml(xml, obj.name, valueSets, namespace);
    const parts = locationParts(field);
    // The scale belongs to the two parts: the Location field itself has none.
    obj.fields = [...obj.fields.filter((f) => f.name !== field.name && !parts.some((p) => p.name === f.name)), parts.length ? compact({ ...field, scale: undefined }) : field, ...parts];
    if (childText(xml, 'trackHistory') === 'true') obj.history = true;
    const childName = childText(xml, 'relationshipName');
    const parent = field.referenceTo?.[0];
    if (childName && parent) {
      // Activity is no SObject type: a lookup declared on it is a child of the parent through LookedUpFromActivity.
      const relationship = compact({ childSObject: obj.name === 'Activity' ? 'LookedUpFromActivity' : obj.name, field: field.name, relationshipName: field.custom ? qualify(namespace, `${childName}__r`) : childName, cascadeDelete: field.cascadeDelete, restrictedDelete: field.restrictedDelete } as ChildRelationship);
      children.push({ parent, relationship });
    }
  };
  /** No field's trackHistory counts on an object whose own file has history off. */
  const dropUntracked = (obj: SObjectSchema, own: XmlNode) => {
    if (childText(own, 'enableHistory') === 'false') delete obj.trackedFields;
  };
  for (const source of tree.objects()) {
    const objName = qualify(namespace, source.name);
    const obj = objects.get(objName) ?? newObject(objName);
    objects.set(objName, obj);
    // An object in metadata API format (`objects/Account.object`, what CumulusCI deploys from `unpackaged/`): its fields and record types lie inside the file.
    if (source.retrieved) {
      const xml = source.retrieved.xml();
      applyObjectMeta(obj, xml);
      // A retrieve of components alone writes this file too: it is the object's own only when it says something of the object.
      if (xml.children.some((c) => !OBJECT_COMPONENTS.has(c.name))) objectFiles.add(objName);
      for (const f of childrenNamed(xml, 'fields')) addField(obj, f);
      for (const rt of childrenNamed(xml, 'recordTypes')) addRecordType(obj, rt, childText(rt, 'fullName') ?? '');
      dropUntracked(obj, xml);
      continue;
    }
    if (source.meta) {
      const xml = source.meta.xml();
      applyObjectMeta(obj, xml);
      objectFiles.add(objName);
      // A deploy also takes fields and record types written inside the object's own file, not decomposed beside it.
      for (const f of childrenNamed(xml, 'fields')) addField(obj, f);
      for (const rt of childrenNamed(xml, 'recordTypes')) addRecordType(obj, rt, childText(rt, 'fullName') ?? '');
    }
    const reasons = source.sharingReasons.map((file) => qualify(namespace, file.name));
    if (reasons.length) obj.sharingReasons = [...(obj.sharingReasons ?? []), ...reasons];
    for (const file of source.fields) addField(obj, file.xml());
    for (const file of source.recordTypes) {
      const rt = file.xml();
      addRecordType(obj, rt, childText(rt, 'fullName') ?? file.name);
    }
    for (const file of source.fieldSets) {
      const fs = file.xml();
      const fsName = childText(fs, 'fullName') ?? file.name;
      const description = childText(fs, 'description');
      const set: FieldSet = {
        name: fsName,
        ...(namespace && { namespace }),
        label: childText(fs, 'label') ?? fsName,
        ...(description !== undefined && { description }),
        fields: childrenNamed(fs, 'displayedFields').map((f) => ({ field: qualifyPath(namespace, childText(f, 'field')) ?? '', required: flag(f, 'isRequired') })),
      };
      obj.fieldSets = [...(obj.fieldSets ?? []).filter((s) => s.name !== fsName), set];
    }
    if (source.meta) dropUntracked(obj, source.meta.xml());
    const validationRules = byNameLaterWins(obj.validationRules, validationRulesIn(source.validationRules, namespace, (rule) => off(objName, 'validationRules', rule)));
    if (validationRules.length) obj.validationRules = validationRules;
  }
  /** Sets facts read from files beside objects/ on their object. */
  const assign = (name: string, facts: Partial<SObjectSchema>) => {
    const obj = objects.get(name) ?? newObject(name);
    objects.set(name, Object.assign(obj, facts));
  };
  // Duplicate rules and matching rules lie beside objects/, named after their object.
  for (const [name, rules] of duplicateRulesUnder(tree, namespace, off)) assign(name, rules);
  // Workflow rules, field updates and tasks lie beside objects/ too: the workflow rules phase runs them (docs/explanation/design/saves.md).
  // Each is its own component: a folder may hold an update or a task whose rule is in another.
  for (const [name, workflowRules] of workflowRulesUnder(tree, namespace, off)) assign(name, { workflowRules });
  for (const [name, workflowFieldUpdates] of workflowFieldUpdatesUnder(tree, namespace)) assign(name, { workflowFieldUpdates });
  for (const [name, workflowTasks] of workflowTasksUnder(tree, namespace)) assign(name, { workflowTasks });

  // The lead field mapping of the conversion lies beside objects/ too; it belongs to Lead (case dml/342).
  const mappings = leadConvertMappingsUnder(tree);
  if (mappings.length) {
    const lead = objects.get('Lead') ?? newObject('Lead');
    objects.set('Lead', Object.assign(lead, { leadConvertMappings: [...(lead.leadConvertMappings ?? []), ...mappings] }));
  }

  // Record-triggered flows lie beside objects/ as well: the save does not run them either, and says so.
  const flows = flowDefinitionsUnder(tree, namespace);
  for (const [name, recordFlows] of recordFlowsOf(flows, namespace)) assign(name, { recordFlows });

  for (const [name, translations] of objectTranslationsUnder(tree, namespace)) {
    const obj = objects.get(name) ?? newObject(name);
    objects.set(name, Object.assign(obj, { translations: { ...obj.translations, ...translations } }));
  }

  for (const [name, sharingRules] of sharingRulesUnder(tree, namespace)) assign(name, { sharingRules });

  // Email alerts lie beside the workflow rules: a flow's Email Alert action finds its alert here.
  for (const [name, emailAlerts] of emailAlertsUnder(tree, namespace, across.emailTemplates)) assign(name, { emailAlerts });

  const customMetadata = customMetadataUnder(tree, namespace);

  // Fields declared on Activity are fields of Task and Event.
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
    // An event is published and custom metadata read: the fields of source are never updateable there, nor createable on metadata.
    if (/__e$/i.test(obj.name)) obj.fields = obj.fields.map((f) => without(f, 'updateable'));
    if (/__mdt$/i.test(obj.name)) obj.fields = obj.fields.map((f) => without(f, 'updateable', 'createable'));
    // An object with record types has RecordTypeId.
    if (obj.recordTypes?.length && !obj.fields.some((f) => f.name === 'RecordTypeId')) obj.fields = [...obj.fields, RECORD_TYPE_ID];
  }

  for (const { parent, relationship } of children) {
    // A parent the source does not customize is listed with only what source says of it.
    const obj = objects.get(parent) ?? { ...newObject(parent), partial: true as const };
    objects.set(parent, obj);
    obj.childRelationships = [...(obj.childRelationships ?? []).filter((r) => r.relationshipName !== relationship.relationshipName), relationship];
  }
  for (const obj of objects.values()) {
    if (obj.childRelationships) obj.childRelationships = [...obj.childRelationships].sort((a, b) => `${a.childSObject}.${a.field}`.localeCompare(`${b.childSObject}.${b.field}`));
    // By code point, as the org lists them (`ReqPick__c` before `Req__c`).
    obj.fields = [...obj.fields].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    if (obj.recordTypes) obj.recordTypes = [...obj.recordTypes].sort((a, b) => a.developerName.localeCompare(b.developerName));
  }
  // Org settings: the Settings files of the source folder (docs/explanation/design/saves.md); what is not there stays unread.
  const settingsFiles: SettingsFiles = {};
  for (const file of tree.files('settings')) {
    const type = SETTINGS_TYPES.find((t) => t === file.name);
    if (type) settingsFiles[type] = file.text();
  }
  const all = [...objects.values()];
  // A package's records name its own objects bare (`Log__c`); installed, the metadata relationship holds the name the org gives them.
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
  return { from: { source: tree.root }, complete: false, objects: all, customMetadata, settings: orgSettingsOf(all, settingsFiles), switchedOff, flowNames, objectFiles, ...(namespace && { namespace }) };
}
