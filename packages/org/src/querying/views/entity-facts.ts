// The objects EntityDefinition has a row for, and what the row says of each (cases soql/550, 552, 558, 591-604, namespaced/010-011). A fact no recording gives is a Gap.

import { NotImplementedError, boolean, string, type SObjectDescribe, type Value } from '@napex/apex-model';
import type { Asking } from '../querier.ts';
import { entityId, entityName, externalModelOf, hasShareTable, isShareableCustom } from '../../records/index.ts';
import { FLAGS, LABELS_THE_SCHEMA_LACKS, ONLY_BY_NAME, ONLY_IN_SYSTEM_MODE, STANDARD_ENTITIES, type StandardEntity } from './standard-entities.ts';

export interface Entity {
  name: string;
  object: Pick<SObjectDescribe, 'name'> & Partial<SObjectDescribe>;
  standard?: StandardEntity;
  derived?: Derived;
  unsettled?: string;
}

type Derived = 'Share' | 'History' | 'ChangeEvent' | 'Feed';

const DERIVED_NAME = /^(.+)__(Share|History|ChangeEvent|Feed)$/i;
const DERIVED: readonly Derived[] = ['Share', 'History', 'ChangeEvent', 'Feed'];
const DERIVED_LABEL: Record<Derived, string> = { Share: 'Share', History: 'History', ChangeEvent: 'Change Event', Feed: 'Feed' };

const OF_OTHER_ORGS = new Set(['AccountBrand']);

const STANDARD_NAMES = new Map([...STANDARD_ENTITIES.keys()].map((name) => [name.toLowerCase(), name]));

export const entityGap = (at: Asking, what: string): NotImplementedError => new NotImplementedError(`a query of EntityDefinition ${what}`, at.loc);

const isCustom = (name: string): boolean => name.includes('__');

const scanned = new WeakSet<Asking['run']>();

function derivedOf(at: Asking, object: SObjectDescribe, derived: Derived, exists: boolean): Entity | undefined {
  const entity: Entity = { name: `${object.name.slice(0, -'__c'.length)}__${derived}`, object, derived };
  if (exists || derived === 'ChangeEvent') return entity;
  if (derived === 'Feed') return object.feedEnabled ? entity : undefined;
  if (derived === 'History' && !scanned.has(at.run)) return { ...entity, unsettled: `made for ${object.name}, which tracks no history, before a query by something else than names` };
  if (derived !== 'Share' || !isShareableCustom(object)) return undefined;
  if (hasShareTable(object)) return entity;
  return object.sharingModel ? undefined : { ...entity, unsettled: `made for ${object.name}, whose object file states no sharingModel` };
}

function objectNamed(at: Asking, name: string): SObjectDescribe | undefined {
  const object = at.sobject(name);
  if (!object) return undefined;
  const spellings = [object.name.toLowerCase()];
  if (object.ownNamespace && /__c$/i.test(object.name)) spellings.push(object.name.slice(`${object.ownNamespace}__`.length).toLowerCase());
  return spellings.includes(name.toLowerCase()) ? object : undefined;
}

function standardNamed(at: Asking, written: string): Entity | undefined {
  const object = objectNamed(at, written);
  const name = STANDARD_NAMES.get(written.toLowerCase()) ?? object?.name;
  if (!name) return undefined;
  const entity: Entity = { name, object: object ?? { name }, standard: STANDARD_ENTITIES.get(name) };
  if (OF_OTHER_ORGS.has(name)) return { ...entity, unsettled: 'an object of orgs with a feature no recording has' };
  if (!ONLY_IN_SYSTEM_MODE.has(name) || at.access.inSystemMode()) return entity;
  return at.access.securityEnforced() ? { ...entity, unsettled: 'WITH SECURITY_ENFORCED' } : undefined;
}

export function entityNamed(at: Asking, name: string): Entity | undefined {
  if (!isCustom(name) && !isCustom(at.sobject(name)?.name ?? '')) return standardNamed(at, name);
  const parts = DERIVED_NAME.exec(name);
  if (!parts) {
    const object = objectNamed(at, name);
    return object && { name: object.name, object };
  }
  const parent = objectNamed(at, `${parts[1]}__c`);
  const derived = DERIVED.find((kind) => kind.toLowerCase() === parts[2]!.toLowerCase())!;
  return parent && derivedOf(at, parent, derived, !!at.sobject(name));
}

export function entityWithId(at: Asking, id: string): Entity | undefined {
  if (/^01I\w{15}$/i.test(id)) throw entityGap(at, 'by a DurableId of 18 characters');
  const [own, derived] = id.split('.');
  const name = /^01I\w{12}$/i.test(own!) ? entityName(at.run, own!) : undefined;
  if (!name || (derived && !/__c$/i.test(name))) return undefined;
  return entityNamed(at, derived ? `${name.slice(0, -'__c'.length)}__${derived}` : name);
}

const missingFromScans = (name: string): boolean => ONLY_BY_NAME.has(name) || OF_OTHER_ORGS.has(name);

export function allEntities(at: Asking): Entity[] {
  scanned.add(at.run);
  const names = [...STANDARD_ENTITIES.keys(), ...at.run.host.sobjectNames()].filter((name) => !missingFromScans(name));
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
  if (entity.derived && namespace && namespace === entity.object.ownNamespace) return [developerName.slice(`${namespace}__`.length)];
  return entity.derived && namespace ? [developerName, developerName.slice(`${namespace}__`.length)] : [developerName];
}

function developerNameOf(at: Asking, entity: Entity): string {
  const [developerName, other] = developerNamesOf(at, entity);
  if (other) throw entityGap(at, `for the DeveloperName of ${entity.name}, made for an object of a package`);
  return developerName!;
}

function labelOf(at: Asking, { name, object, derived }: Entity, plural = false): string {
  const [lacked, lackedPlural] = LABELS_THE_SCHEMA_LACKS[name] ?? [];
  const label = (plural && !derived ? (object.labelPlural ?? lackedPlural) : (object.label ?? lacked))?.trim();
  if (label === undefined) throw entityGap(at, `for the label of ${name}, which the schema lacks`);
  return derived ? `${DERIVED_LABEL[derived]}: ${label}` : label;
}

function modelsOf(at: Asking, { name, object, standard }: Entity): readonly [internal: string, external: string] {
  const unrecorded = () => entityGap(at, `for the sharing model of ${name}`);
  if (/__(mdt|e)$/i.test(object.name)) return ['ReadWrite', 'Private'];
  if (object.customSetting) return ['ReadWrite', 'ReadWrite'];
  if (isCustom(object.name)) {
    if (!object.sharingModel || !/__c$/i.test(object.name)) throw unrecorded();
    return [object.sharingModel, externalModelOf(object)];
  }
  const models = standard?.models;
  if (!models || (object.sharingModel && object.sharingModel !== models[0] && !object.externalSharingModel)) throw unrecorded();
  return [object.sharingModel ?? models[0], object.externalSharingModel ?? models[1]];
}

const DERIVED_PREFIX: Record<Derived, string> = { Share: '02c', History: '017', Feed: '0D5', ChangeEvent: '1CE' };

const givenKeyPrefix = ({ object, derived, standard }: Entity): string | null | undefined => (standard ? standard.keyPrefix : derived ? DERIVED_PREFIX[derived] : object.keyPrefix);

function keyPrefixOf(at: Asking, entity: Entity): string | null {
  const prefix = givenKeyPrefix(entity);
  if (prefix === undefined) throw entityGap(at, `for the KeyPrefix of ${entity.name}, which the schema lacks`);
  return prefix;
}

export const hasUnknownKeyPrefix = (entity: Entity): boolean => givenKeyPrefix(entity) === undefined;

export const startOfKeyPrefix = ({ name }: Entity): string | undefined => ({ c: 'a', e: 'e', mdt: 'm' })[name.slice(name.lastIndexOf('__') + 2).toLowerCase()];

const DERIVED_FLAGS: Record<Derived, string> = { ChangeEvent: '0110000111', Share: '0001010111', History: '0001010101', Feed: '0001010001' };

function flagsOf(at: Asking, { name, object, derived, standard }: Entity): string {
  if (standard) return standard.flags;
  if (derived) return DERIVED_FLAGS[derived];
  if (object.customSetting) return '1001110111';
  if (/__mdt$/i.test(name)) return '1001010110';
  if (/__e$/i.test(name)) return '1110000100';
  if (!/__c$/i.test(name)) throw entityGap(at, `for the flags of ${name}`);
  return `1111${object.searchable ? 1 : 0}1${object.feedEnabled ? 1 : 0}111`;
}

const flagFact = (place: number) => (at: Asking, entity: Entity): Value => boolean(flagsOf(at, entity)[place] === '1');

function feedEnabledOf(at: Asking, entity: Entity): Value {
  const filed = entity.standard && entity.object.feedEnabled;
  return filed === undefined ? flagFact(FLAGS.indexOf('isfeedenabled'))(at, entity) : boolean(filed);
}

function publisherOf(at: Asking, entity: Entity): string {
  if (entity.standard || entity.derived) return 'System';
  if (!isCustom(entity.name)) throw entityGap(at, `for the PublisherId of ${entity.name}`);
  return nameParts(at, entity).namespace ?? '<local>';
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
  ...Object.fromEntries(FLAGS.map((flag, place) => [flag, flagFact(place)])),
  isfeedenabled: feedEnabledOf,
  publisherid: (at, entity) => string(publisherOf(at, entity)),
  iscustomsetting: (_, { object, derived }) => boolean(!derived && !!object.customSetting),
};

export function entityFact(at: Asking, entity: Entity, field: string): Value {
  const fact = FACTS[field.toLowerCase()];
  if (!fact) throw entityGap(at, `for the field ${field}`);
  return fact(at, entity);
}

export const possibleFacts = (at: Asking, entity: Entity, field: string): Value[] =>
  field.toLowerCase() === 'developername' ? developerNamesOf(at, entity).map(string) : [entityFact(at, entity, field)];
