// Schema describes (cases describe/*): SObjectType, SObjectField tokens, DescribeSObjectResult and its
// record type infos, from the org's mirror. Field describe results are describe-fields.ts.

import { ApexException, NotImplementedError, boolean, definePlugin, integer, javaHash, ref, sobjectFieldOf, sobjectTypeName, sobjectTypeValue, string, type SObjectFieldState, type NativeContext, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { foldedMap } from './collections.ts';
import { referencedOnly } from './referenced-objects.ts';
import { identityMethods } from './describe-identity.ts';
import { accessView, type ObjectOp } from './access-view.ts';
import { newOfType } from './new-sobject.ts';
import { objectLabel } from './describe-translations.ts';
import { childRelationshipsValue } from './describe-children.ts';
import { FIELD_SETS, fieldSetsValue } from './describe-fieldsets.ts';
import { FIELD_DESCRIBE, FIELDS, fieldDescribeValue, fieldsValue, localNameOf } from './describe-fields.ts';

type RecordType = NonNullable<SObjectDescribe['recordTypes']>[number];

const DESCRIBE = 'Schema.DescribeSObjectResult';
const RECORD_TYPE_INFO = 'Schema.RecordTypeInfo';

function describeOf(self: Value): SObjectDescribe {
  return (self as { t: 'Ref'; v: { native: SObjectDescribe } }).v.native;
}

/** The describe getters a static describe also answers as members, by lowercase name (case describe/142). */
export const DESCRIBE_MEMBERS = new Set(['name', 'label', 'labelplural', 'keyprefix', 'localname']);

const RECORD_TYPE_PROPERTIES = new Map<string, [getter: string, type: string]>([
  ['name', ['getName', 'String']],
  ['developername', ['getDeveloperName', 'String']],
  ['recordtypeid', ['getRecordTypeId', 'Id']],
  ['active', ['isActive', 'Boolean']],
  ['available', ['isAvailable', 'Boolean']],
  ['master', ['isMaster', 'Boolean']],
  ['defaultrecordtypemapping', ['isDefaultRecordTypeMapping', 'Boolean']],
]);

function recordTypeOf(self: Value): RecordType {
  return (self as { t: 'Ref'; v: { native: RecordType } }).v.native;
}

/** The describe of the object a Schema.SObjectType value names. */
export function describeValue(ctx: NativeContext, self: Value): Value {
  const name = self?.t === 'Ref' ? sobjectTypeName(self.v) : undefined;
  return describeNamed(ctx, name, false);
}

/** `staticForm`: `SObjectType.Account`, whose `fields.Name` is a field describe (case describe/009). */
function describeNamed(ctx: NativeContext, name: string | undefined, staticForm: boolean): Value {
  let d: SObjectDescribe | undefined;
  try {
    d = name ? ctx.sobject(name, { describing: true }) : undefined;
  } catch (err) {
    // A slim mirror lists every object of the org but keeps the files of some; the rest are a gap, not a crash.
    if (!(err instanceof Error) || !/has no objects\//.test(err.message)) throw err;
    throw new NotImplementedError(`the describe of ${name}, whose file the schema lacks`, ctx.loc);
  }
  d ??= referencedOnly(ctx, name);
  if (!d) throw new NotImplementedError(`the describe of ${name}, which the schema lacks`, ctx.loc);
  return ref({ type: { name: DESCRIBE, args: [] }, fields: new Map([['fields', fieldsValue(d, staticForm)], ['fieldSets', fieldSetsValue(d, staticForm)]]), native: d });
}

/** The org's objects by lowercase name, and the state of the Map getGlobalDescribe returns: kept by the schema's array of names, which is the same each time. */
interface Global {
  byKey: Map<string, string>;
  map?: unknown;
}
const GLOBALS = new WeakMap<readonly string[], Global>();

function globalOf(ctx: NativeContext): Global {
  const names = ctx.sobjectNames();
  let g = GLOBALS.get(names);
  if (!g) GLOBALS.set(names, (g = { byKey: new Map(names.map((n) => [n.toLowerCase(), n])) }));
  return g;
}

/** Every object of the org, keyed by lower-case API name (case describe/100). */
function globalDescribe(ctx: NativeContext): Value {
  const g = globalOf(ctx);
  const args = [{ name: 'String', args: [] }, { name: 'Schema.SObjectType', args: [] }] as const;
  // Every call may return the same table: put, remove and clear of this Map stop with a gap before they change it.
  if (g.map) return ctx.newObject({ name: 'Map', args: [...args] }, g.map);
  // Keys compare ignoring case. Whether the map can be changed is not recorded.
  const entries = [...g.byKey].map(([key, name]): [Value, Value] => [string(key), sobjectTypeValue(name)]);
  const made = foldedMap(ctx, args[0], args[1], entries, 'the Map from Schema.getGlobalDescribe()');
  g.map = (made as { t: 'Ref'; v: { native: unknown } }).v.native;
  return made;
}

/** `Schema.describeSObjects(names)`: a describe per name, in order, whatever the case of the name (case describe/104). */
function describeSObjects(ctx: NativeContext, names: Value): Value {
  if (names?.t !== 'Ref') throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
  const items = (names.v.native as { items?: Value[] } | undefined)?.items ?? [];
  const list = ctx.construct({ name: 'List', args: [{ name: DESCRIBE, args: [] }] }, []);
  for (const item of items) {
    const name = item?.t === 'String' ? item.v : undefined;
    const known = name ? globalOf(ctx).byKey.get(name.toLowerCase()) : undefined;
    // An unknown custom name does not exist; an unknown standard one may only be missing from the schema.
    if (!known && (!name || /__\w+$/.test(name))) {
      throw new ApexException('System.InvalidParameterValueException', `Invalid sobject provided. The Schema.describeSObject() methods does not support the ${name ?? 'null'} sobject as a parameter. The sobject provided does not exist.`);
    }
    ctx.call(list, 'add', [describeNamed(ctx, known ?? name, false)]);
  }
  return list;
}

function recordTypes(ctx: NativeContext, d: SObjectDescribe): RecordType[] {
  if (!d.recordTypes) throw new NotImplementedError(`the record types of ${d.name}, which the schema lacks`, ctx.loc);
  // The Master record type is the default mapping unless the running user's profile makes another record type the default (cases describe/133, dml/343).
  const other = d.recordTypes.some((rt) => !rt.master && rt.default);
  return d.recordTypes.map((rt) => {
    if (!rt.master) return rt;
    const { default: _was, ...rest } = rt;
    return other ? rest : { ...rest, default: true };
  });
}

function recordTypeMap(ctx: NativeContext, d: SObjectDescribe, key: (rt: RecordType) => string | undefined): Value {
  const map = ctx.construct({ name: 'Map', args: [{ name: 'String', args: [] }, { name: RECORD_TYPE_INFO, args: [] }] }, []);
  for (const rt of recordTypes(ctx, d)) {
    const k = key(rt);
    if (k === undefined) throw new NotImplementedError(`the Id of record type ${rt.developerName}, which the schema lacks`, ctx.loc);
    ctx.call(map, 'put', [string(k), ref({ type: { name: RECORD_TYPE_INFO, args: [] }, fields: new Map(), native: rt })]);
  }
  return map;
}


const MERGEABLE = new Set(['Account', 'Contact', 'Lead', 'Case']);

/** An access flag of the object: the mirror lists the ones that are true (a mirror from source gives an object the usual ones). */
function objectFlag(name: string, get: (d: SObjectDescribe) => true | undefined, op?: ObjectOp) {
  return {
    params: [],
    returns: 'Boolean',
    // What the running user's permissions allow of the object (cases tests/Tst_FieldAccess).
    impl: (ctx: NativeContext, self: Value) => boolean(!APEX_REFUSES.has(`${describeOf(self).name}.${name}`) && !!get(describeOf(self)) && (!op || accessView(ctx).canObject(describeOf(self), op))),
  };
}

/** What the REST describe, which the mirror keeps, allows and Apex does not: a RecordType cannot be created or changed by DML (case describe/014). */
const APEX_REFUSES = new Set(['RecordType.isCreateable', 'RecordType.isUpdateable']);

function tokenOf(self: Value): SObjectFieldState {
  const t = self?.t === 'Ref' ? sobjectFieldOf(self.v) : undefined;
  if (!t) throw new Error('SObjectField method on a value that is no SObjectField');
  return t;
}

export const describePlugin = definePlugin({
  name: 'stdlib/describe',
  register(r) {
    r.defineClass('SObjectDescribeOptions', { namespace: 'Schema', enumValues: ['DEFAULT', 'FULL', 'DEFERRED'] });

    r.defineClass('Schema', {
      namespace: 'System',
      statics: {
        describeSObjects: [
          { params: ['List<String>'], returns: `List<${DESCRIBE}>`, impl: (ctx, [names]) => describeSObjects(ctx, names!) },
          // The options only choose how soon the field describes load (case describe/104).
          { params: ['List<String>', 'Schema.SObjectDescribeOptions'], returns: `List<${DESCRIBE}>`, impl: (ctx, [names]) => describeSObjects(ctx, names!) },
        ],
        getGlobalDescribe: {
          params: [],
          returns: 'Map<String, Schema.SObjectType>',
          impl: globalDescribe,
        },
      },
    });

    r.defineClass('SObjectType', {
      namespace: 'Schema',
      // `SObjectType.Account` is the describe itself (case describe/009).
      // `<Name>.fields` is the type's fields as tokens (`Contact.fields.Name`, case describe/123).
      staticLookup: (ctx, name) => {
        const tokens = /^(.+)\.fields$/i.exec(name)?.[1];
        if (tokens) return ctx.sobject(tokens, { describing: true }) ? { type: FIELDS, value: fieldsValue(ctx.sobject(tokens, { describing: true })!, 'token') } : undefined;
        return ctx.sobject(name, { describing: true }) ? { type: DESCRIBE, value: describeNamed(ctx, name, true) } : undefined;
      },
      // `Account.SObjectType.fields.Name`: the type's fields as tokens, from the token itself (case describe/132).
      memberLookup: (ctx, self, name) => (name.toLowerCase() === 'fields' ? { type: FIELDS, value: fieldsValue(describeOf(describeValue(ctx, ref(self))), 'token') } : undefined),
      instance: {
        newSObject: [
          { params: [], returns: 'SObject', impl: (ctx, self) => newOfType(ctx, self, []) },
          { params: ['Id'], returns: 'SObject', impl: (ctx, self, args) => newOfType(ctx, self, args) },
          { params: ['Id', 'Boolean'], returns: 'SObject', impl: (ctx, self, args) => newOfType(ctx, self, args) },
        ],
        getDescribe: [
          { params: [], returns: DESCRIBE, impl: (ctx, self) => describeValue(ctx, self) },
          // DEFERRED only delays field describes; the result is the same (case describe/001).
          { params: ['Schema.SObjectDescribeOptions'], returns: DESCRIBE, impl: (ctx, self) => describeValue(ctx, self) },
        ],
      },
    });

    // `Account.Name` (case describe/003): prints its field name, equal by object and field.
    r.defineClass('SObjectField', {
      namespace: 'Schema',
      // `Schema.Thing__Share.RowCause.Reason__c`: the sharing reason's value; a package's carries its namespace, which its own code leaves out (case dml/301).
      memberLookup: (ctx, self, name) => {
        const t = self.native as SObjectFieldState;
        if (t.field.toLowerCase() !== 'rowcause') return undefined;
        const values = ctx.sobject(t.sobject)?.fields.find((f) => f.name === 'RowCause')?.picklist ?? [];
        const found = values.find((p) => p.value.toLowerCase() === name.toLowerCase()) ?? values.find((p) => p.value.toLowerCase().endsWith(`__${name.toLowerCase()}`));
        return found ? { type: 'String', value: string(found.value) } : undefined;
      },
      instance: {
        toString: { params: [], returns: 'String', impl: (_: NativeContext, self: Value) => string(tokenOf(self).field) },
        equals: { params: ['Object'], returns: 'Boolean', impl: (_, self, [other]) => {
            const o = other?.t === 'Ref' ? sobjectFieldOf(other.v) : undefined;
            const t = tokenOf(self);
            return boolean(!!o && o.sobject.toLowerCase() === t.sobject.toLowerCase() && o.field.toLowerCase() === t.field.toLowerCase());
          } },
        hashCode: { params: [], returns: 'Integer', impl: (_, self) => integer(javaHash(`${tokenOf(self).sobject}.${tokenOf(self).field}`.toLowerCase())) },
        getDescribe: { params: [], returns: FIELD_DESCRIBE, impl: (ctx, self) => fieldDescribeValue(ctx, tokenOf(self).sobject, tokenOf(self).field) },
      },
    });

    r.defineClass('DescribeSObjectResult', {
      namespace: 'Schema',
      fields: { fields: FIELDS, fieldSets: FIELD_SETS },
      // `Schema.SObjectType.Account.name` and `.label`: the getters read as members (case describe/142).
      memberLookup: (ctx, self, name) => (DESCRIBE_MEMBERS.has(name.toLowerCase()) ? { type: 'String', value: ctx.call(ref(self), `get${name}`, []) } : undefined),
      instance: {
        // Two describes of one object are equal (case describe/131).
        ...identityMethods((self) => describeOf(self).name.toLowerCase()),
        getKeyPrefix: { params: [], returns: 'String', impl: (_: NativeContext, self: Value) => (describeOf(self).keyPrefix ? string(describeOf(self).keyPrefix!) : null) },
        getName: { params: [], returns: 'String', impl: (_, self) => string(describeOf(self).name) },
        getLocalName: { params: [], returns: 'String', impl: (ctx, self) => localNameOf(ctx, describeOf(self).name) },
        getLabel: { params: [], returns: 'String', impl: (ctx, self) => {
            const l = objectLabel(ctx, describeOf(self), false);
            if (l === undefined) throw new NotImplementedError(`the label of ${describeOf(self).name}, which the schema lacks`, ctx.loc);
            return string(l);
          } },
        getLabelPlural: { params: [], returns: 'String', impl: (ctx, self) => {
            const l = objectLabel(ctx, describeOf(self), true);
            if (l === undefined) throw new NotImplementedError(`the plural label of ${describeOf(self).name}, which the schema lacks`, ctx.loc);
            return string(l);
          } },
        isCustom: { params: [], returns: 'Boolean', impl: (_, self) => boolean(!!describeOf(self).custom || /__c$/i.test(describeOf(self).name)) },
        isCustomSetting: { params: [], returns: 'Boolean', impl: (_, self) => boolean(!!describeOf(self).customSetting) },
        // A standard object tracks its feed where the schema has its `<Name>Feed` object; a custom one where its source says `enableFeeds` (case describe/124).
        isFeedEnabled: { params: [], returns: 'Boolean', impl: (ctx, self) => {
            const d = describeOf(self);
            return boolean(!!d.feedEnabled || (!/__/.test(d.name) && ctx.sobject(`${d.name}Feed`) !== undefined));
          } },
        isDeprecatedAndHidden: { params: [], returns: 'Boolean', impl: () => boolean(false) },
        isAccessible: { params: [], returns: 'Boolean', impl: (ctx, self) => boolean(accessView(ctx).canObject(describeOf(self), 'read')) },
        isQueryable: objectFlag('isQueryable', (d) => d.queryable),
        isCreateable: objectFlag('isCreateable', (d) => d.createable, 'create'),
        isUpdateable: objectFlag('isUpdateable', (d) => d.updateable, 'edit'),
        isDeletable: objectFlag('isDeletable', (d) => d.deletable, 'delete'),
        isSearchable: { params: [], returns: 'Boolean', impl: (ctx, self) => {
            const d = describeOf(self);
            if (d.partial && !d.searchable) throw new NotImplementedError(`isSearchable() of ${d.name}, which the schema lacks`, ctx.loc);
            return boolean(!!d.searchable);
          } },
        // The objects the platform can merge; a custom object never.
        isMergeable: { params: [], returns: 'Boolean', impl: (_, self) => boolean(MERGEABLE.has(describeOf(self).name)) },
        // Undelete works for what can be deleted, except the share rows of a record (case describe/014).
        isUndeletable: { params: [], returns: 'Boolean', impl: (_, self) => boolean(!!describeOf(self).deletable && !/Share$/.test(describeOf(self).name)) },
        getSObjectType: { params: [], returns: 'Schema.SObjectType', impl: (_, self) => sobjectTypeValue(describeOf(self).name) },
        getChildRelationships: { params: [], returns: 'List<Schema.ChildRelationship>', impl: (ctx, self) => childRelationshipsValue(ctx, describeOf(self)) },
        getRecordTypeInfosByDeveloperName: { params: [], returns: `Map<String,${RECORD_TYPE_INFO}>`, impl: (ctx, self) => recordTypeMap(ctx, describeOf(self), (rt) => rt.developerName) },
        getRecordTypeInfosByName: { params: [], returns: `Map<String,${RECORD_TYPE_INFO}>`, impl: (ctx, self) => recordTypeMap(ctx, describeOf(self), (rt) => rt.name) },
        // describe/111: the Master record type of an object that has no other; the schema's order for the rest (an object with record types is unrecorded).
        getRecordTypeInfos: {
          params: [],
          returns: `List<${RECORD_TYPE_INFO}>`,
          impl: (ctx, self) => {
            const list = ctx.construct({ name: 'List', args: [{ name: RECORD_TYPE_INFO, args: [] }] }, []);
            for (const rt of recordTypes(ctx, describeOf(self))) ctx.call(list, 'add', [ref({ type: { name: RECORD_TYPE_INFO, args: [] }, fields: new Map(), native: rt })]);
            return list;
          },
        },
        getRecordTypeInfosById: { params: [], returns: `Map<Id,${RECORD_TYPE_INFO}>`, impl: (ctx, self) => recordTypeMap(ctx, describeOf(self), (rt) => rt.id) },
      },
    });

    r.defineClass('RecordTypeInfo', {
      namespace: 'Schema',
      // `info.Name`, `.recordTypeId` and the like read as the getters do (case describe/203).
      memberLookup: (ctx, self, name) => {
        const property = RECORD_TYPE_PROPERTIES.get(name.toLowerCase());
        return property ? { type: property[1], value: ctx.call(ref(self), property[0], []) } : undefined;
      },
      instance: {
        getDeveloperName: { params: [], returns: 'String', impl: (_, self) => string(recordTypeOf(self).developerName) },
        getName: { params: [], returns: 'String', impl: (_, self) => string(recordTypeOf(self).name) },
        getRecordTypeId: { params: [], returns: 'Id', impl: (ctx, self) => {
            const id = recordTypeOf(self).id;
            if (!id) throw new NotImplementedError(`the Id of record type ${recordTypeOf(self).developerName}, which the schema lacks`, ctx.loc);
            return string(id);
          } },
        isMaster: { params: [], returns: 'Boolean', impl: (_, self) => boolean(!!recordTypeOf(self).master) },
        isActive: { params: [], returns: 'Boolean', impl: (_, self) => boolean(!!recordTypeOf(self).active) },
        // The Master record type is available, and an active one the running user is assigned (cases describe/133, dml/503).
        isAvailable: { params: [], returns: 'Boolean', impl: (_, self) => boolean(!!recordTypeOf(self).master || (!!recordTypeOf(self).active && !recordTypeOf(self).unassigned)) },
        isDefaultRecordTypeMapping: { params: [], returns: 'Boolean', impl: (_, self) => boolean(!!recordTypeOf(self).default) },
      },
    });
  },
});
