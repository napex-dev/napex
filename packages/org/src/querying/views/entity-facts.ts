// The objects EntityDefinition has a row for, and what the row says of each (cases soql/550, 552, 558). A fact no recording gives is a Gap.

import { NotImplementedError, boolean, string, type SObjectDescribe, type Value } from '@napex/apex-model';
import type { Asking } from '../querier.ts';
import { entityId, entityName, externalModelOf, hasShareTable, isShareableCustom } from '../../records/index.ts';

export interface Entity {
  name: string;
  object: SObjectDescribe;
  derived?: Derived;
  unsettled?: string;
}

type Derived = 'Share' | 'History' | 'ChangeEvent' | 'Feed';

const DERIVED_NAME = /^(.+)__(Share|History|ChangeEvent|Feed)$/i;
const DERIVED: readonly Derived[] = ['Share', 'History', 'ChangeEvent', 'Feed'];
const DERIVED_LABEL: Record<Derived, string> = { Share: 'Share', History: 'History', ChangeEvent: 'Change Event', Feed: 'Feed' };

const STANDARD_MODELS = new Map(Object.entries({
  'ReadWrite|Private': 'Account AccountChangeEvent AccountHistory Asset Contact Contract Opportunity Order',
  'ReadWrite|ReadWrite': 'AccountShare ActivityHistory ApexClass EmailMessage EntityDefinition Group Name OpportunityLineItem OrderItem Organization Product2 Profile RecordType Solution',
  'ReadWriteTransfer|Private': 'Case Lead',
  'Private|Private': 'ContentDocument ContentVersion Event Task',
  'FullAccess|Private': 'Campaign',
  'Read|Private': 'User',
  'ReadSelect|ReadSelect': 'Pricebook2',
  'ControlledByParent|ControlledByParent': 'AccountContactRole',
  'ControlledByCampaign|ControlledByCampaign': 'CampaignMember',
}).flatMap(([models, names]) => names.split(' ').map((name) => [name, models.split('|') as [string, string]] as const)));

export const entityGap = (at: Asking, what: string): NotImplementedError => new NotImplementedError(`a query of EntityDefinition ${what}`, at.loc);

const isCustom = (name: string): boolean => name.includes('__');

function derivedOf(object: SObjectDescribe, derived: Derived, exists: boolean): Entity | undefined {
  const entity: Entity = { name: `${object.name.slice(0, -'__c'.length)}__${derived}`, object, derived };
  if (exists || derived === 'ChangeEvent') return entity;
  if (derived === 'Feed') return object.feedEnabled ? { ...entity, unsettled: 'whose Feed object the schema lacks' } : undefined;
  if (derived === 'Share' && isShareableCustom(object) && !object.sharingModel && !hasShareTable(object)) return { ...entity, unsettled: 'whose object file states no sharingModel' };
  return undefined;
}

function objectNamed(at: Asking, name: string): SObjectDescribe | undefined {
  const object = at.sobject(name);
  if (object?.ownNamespace && isCustom(name)) throw entityGap(at, 'in a project with a namespace of its own');
  return object?.name.toLowerCase() === name.toLowerCase() ? object : undefined;
}

export function entityNamed(at: Asking, name: string): Entity | undefined {
  const parts = DERIVED_NAME.exec(name);
  if (!parts) {
    const object = objectNamed(at, name);
    return object && { name: object.name, object };
  }
  const parent = objectNamed(at, `${parts[1]}__c`);
  const derived = DERIVED.find((kind) => kind.toLowerCase() === parts[2]!.toLowerCase())!;
  const entity = parent ? derivedOf(parent, derived, false) : undefined;
  if (entity || !parent) return entity;
  return at.sobject(name) ? derivedOf(parent, derived, true) : undefined;
}

export function entityWithId(at: Asking, id: string): Entity | undefined {
  if (/^01I\w{15}$/i.test(id)) throw entityGap(at, 'by a DurableId of 18 characters');
  const [own, derived] = id.split('.');
  const name = /^01I\w{12}$/i.test(own!) ? entityName(at.run, own!) : undefined;
  if (!name || (derived && !/__c$/i.test(name))) return undefined;
  return entityNamed(at, derived ? `${name.slice(0, -'__c'.length)}__${derived}` : name);
}

export function allEntities(at: Asking): Entity[] {
  const names = at.run.host.sobjectNames();
  const made = names.filter((name) => /__c$/i.test(name)).flatMap((name) => DERIVED.map((derived) => `${name.slice(0, -'__c'.length)}__${derived}`));
  return [...new Map([...names, ...made].map((name) => [name.toLowerCase(), name])).values()].flatMap((name) => entityNamed(at, name) ?? []);
}

function nameParts(at: Asking, { name, derived }: Entity): { developerName: string; namespace: string | null } {
  if (!isCustom(name)) return { developerName: name, namespace: null };
  const parts = name.split('__');
  const namespace = parts.length > 2 ? parts[0]! : null;
  if (derived) return { developerName: name, namespace };
  if (!/^(c|e|mdt)$/i.test(parts.at(-1)!)) throw entityGap(at, `for ${name}, an object that is not custom, a custom setting, metadata type or platform event`);
  return { developerName: parts.at(-2)!, namespace };
}

function developerNamesOf(at: Asking, entity: Entity): string[] {
  const { developerName, namespace } = nameParts(at, entity);
  return entity.derived && namespace ? [developerName, developerName.slice(`${namespace}__`.length)] : [developerName];
}

function developerNameOf(at: Asking, entity: Entity): string {
  const [developerName, other] = developerNamesOf(at, entity);
  if (other) throw entityGap(at, `for the DeveloperName of ${entity.name}, made for an object of a package`);
  return developerName!;
}

function labelOf(at: Asking, { name, object, derived }: Entity, plural = false): string {
  const label = plural && !derived ? object.labelPlural : object.label;
  if (label === undefined) throw entityGap(at, `for the label of ${name}, which the schema lacks`);
  return derived ? `${DERIVED_LABEL[derived]}: ${label}` : label;
}

function modelsOf(at: Asking, { name, object }: Entity): readonly [internal: string, external: string] {
  const unrecorded = () => entityGap(at, `for the sharing model of ${name}`);
  if (/__(mdt|e)$/i.test(object.name)) return ['ReadWrite', 'Private'];
  if (object.customSetting) return ['ReadWrite', 'ReadWrite'];
  if (isCustom(object.name)) {
    if (!object.sharingModel || !/__c$/i.test(object.name)) throw unrecorded();
    return [object.sharingModel, externalModelOf(object)];
  }
  const standard = STANDARD_MODELS.get(name);
  if (!standard || (object.sharingModel && object.sharingModel !== standard[0] && !object.externalSharingModel)) throw unrecorded();
  return [object.sharingModel ?? standard[0], object.externalSharingModel ?? standard[1]];
}

const PREFIXES_THE_SCHEMA_LACKS = new Map([['ActivityHistory', null], ['Name', null], ['AccountChangeEvent', '1CE'], ['AccountHistory', '017']]);

function keyPrefixOf(at: Asking, { name, object, derived }: Entity): string | null {
  const prefix = derived ? at.sobject(name)?.keyPrefix : object.keyPrefix;
  if (prefix) return prefix;
  const recorded = PREFIXES_THE_SCHEMA_LACKS.get(name);
  if (recorded === undefined) throw entityGap(at, `for the KeyPrefix of ${name}, which the schema lacks`);
  return recorded;
}

function deploymentStatusOf(at: Asking, { name, object, derived }: Entity): string | null {
  if (derived || !isCustom(name)) return null;
  if (object.unrecordedSettings) throw entityGap(at, `for the DeploymentStatus of ${name}, an object with reports enabled or in development`);
  return 'Deployed';
}

function durableIdOf(at: Asking, entity: Entity): string {
  nameParts(at, entity);
  const id = entityId(entity.object.name);
  return entity.derived ? `${id}.${entity.derived}` : id;
}

const text = (v: string | null): Value => (v === null ? null : string(v));

const FACTS: Record<string, (at: Asking, entity: Entity) => Value> = {
  id: () => string('000000000000000AAA'),
  qualifiedapiname: (_, entity) => string(entity.name),
  developername: (at, entity) => string(developerNameOf(at, entity)),
  namespaceprefix: (at, entity) => text(nameParts(at, entity).namespace),
  label: (at, entity) => string(labelOf(at, entity)),
  masterlabel: (at, entity) => string(labelOf(at, entity)),
  plurallabel: (at, entity) => string(labelOf(at, entity, true)),
  durableid: (at, entity) => string(durableIdOf(at, entity)),
  keyprefix: (at, entity) => text(keyPrefixOf(at, entity)),
  internalsharingmodel: (at, entity) => string(modelsOf(at, entity)[0]),
  externalsharingmodel: (at, entity) => string(modelsOf(at, entity)[1]),
  deploymentstatus: (at, entity) => text(deploymentStatusOf(at, entity)),
  iscustomsetting: (_, { object, derived }) => boolean(!derived && !!object.customSetting),
};

export function entityFact(at: Asking, entity: Entity, field: string): Value {
  const fact = FACTS[field.toLowerCase()];
  if (!fact) throw entityGap(at, `for the field ${field}`);
  return fact(at, entity);
}

export const possibleFacts = (at: Asking, entity: Entity, field: string): Value[] =>
  field.toLowerCase() === 'developername' ? developerNamesOf(at, entity).map(string) : [entityFact(at, entity, field)];
