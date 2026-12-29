// Schema describes: SObjectType, SObjectField, DescribeSObjectResult and record type infos; field describes are in describe-fields.ts (cases describe/*).
import { accessView, type ObjectOp } from '@napex/org/access';
import { ApexException, lackingIn, NotImplementedError, boolean, defineNativeClasses, integer, javaHash, ref, sobjectFieldOf, sobjectTypeName, sobjectTypeValue, string, type SObjectFieldState, type NativeContext, type SObjectDescribe, type SObjectLookup, type Value, unsupportedInJson, sharingReason, enumConstant, nullArgumentAt, type ApexObject } from '@napex/apex-model';
import { foldedMap } from '@napex/apex-values';
import { referencedOnly, apexRefuses, inDescribeOrder, isCustomObject, isFeedEnabled, isMergeable, isRecordTypeAvailable, isSearchable, isUndeletable } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';
import { readAsProperties } from './describe-properties.ts';
import { identityMethods } from './describe-identity.ts';
import { describeJson } from './describe-json.ts';
import { newOfType } from './new-sobject.ts';
import { objectLabel } from './describe-translations.ts';
import { childRelationshipsValue } from './describe-children.ts';
import { FIELD_SETS, fieldSetsValue } from './describe-fieldsets.ts';
import { FIELD_DESCRIBE, FIELDS, fieldDescribeValue, fieldsValue, localNameOf } from './describe-fields.ts';

type RecordType = NonNullable<SObjectDescribe['recordTypes']>[number];

const DESCRIBE = 'Schema.DescribeSObjectResult';
const RECORD_TYPE_INFO = 'Schema.RecordTypeInfo';

const UNANSWERED = {
  associateEntityType: 'String',
  associateParentEntity: 'String',
  dataTranslationEnabled: 'Boolean',
  defaultImplementation: 'String',
  hasSubtypes: 'Boolean',
  implementedBy: 'String',
  implementsInterfaces: 'String',
  isInterface: 'Boolean',
  isSubtype: 'Boolean',
  mruEnabled: 'Boolean',
  sobjectDescribeOption: 'Schema.SObjectDescribeOptions',
};

function describeOf(self: Value): SObjectDescribe {
  return (self as { t: 'Ref'; v: { native: SObjectDescribe } }).v.native;
}

function listed(ctx: NativeContext, d: SObjectDescribe, method: string): SObjectDescribe {
  if (d.describedOnly) throw new NotImplementedError(`${method}() of the describe of ${d.name}, an object the org does not list`, ctx.loc);
  return d;
}

function recordTypeOf(self: Value): RecordType {
  return (self as { t: 'Ref'; v: { native: RecordType } }).v.native;
}

const DESCRIBE_OPTIONS = new WeakMap<ApexObject, string | null>();

function describeValue(ctx: NativeContext, self: Value): Value {
  const name = self?.t === 'Ref' ? sobjectTypeName(self.v) : undefined;
  return describeNamed(ctx, name, false, { describing: true, unlisted: true });
}

function withOption(value: Value, option: Value | undefined): Value {
  if (option === undefined) return value;
  const name = option?.t === 'Ref' ? enumConstant(option.v)?.name : undefined;
  DESCRIBE_OPTIONS.set((value as { v: ApexObject }).v, name === undefined ? null : name === 'FULL' ? 'FULL' : 'DEFERRED');
  return value;
}

function describeNamed(ctx: NativeContext, name: string | undefined, staticForm: boolean, lookup: SObjectLookup = { describing: true }): Value {
  let d: SObjectDescribe | undefined;
  try {
    d = name ? ctx.sobject(name, lookup) : undefined;
  } catch (err) {
    if (!(err instanceof Error) || !/has no objects\//.test(err.message)) throw err;
    throw new NotImplementedError(`the describe of ${name}, whose file the schema lacks`, ctx.loc, lackingIn(name));
  }
  d ??= referencedOnly(orgRun(ctx), name);
  if (!d) throw new NotImplementedError(`the describe of ${name}, which the schema lacks`, ctx.loc, lackingIn(name));
  return ref({ type: { name: DESCRIBE, args: [] }, fields: new Map([['fields', fieldsValue(d, staticForm)], ['fieldSets', fieldSetsValue(d, staticForm)]]), native: d });
}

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

function globalDescribe(ctx: NativeContext): Value {
  const g = globalOf(ctx);
  const args = [{ name: 'String', args: [] }, { name: 'Schema.SObjectType', args: [] }] as const;
  if (g.map) return ctx.newObject({ name: 'Map', args: [...args] }, g.map);
  const entries = [...g.byKey].map(([key, name]): [Value, Value] => [string(key), sobjectTypeValue(name)]);
  const made = foldedMap(ctx, args[0], args[1], entries, 'the Map from Schema.getGlobalDescribe()');
  g.map = (made as { t: 'Ref'; v: { native: unknown } }).v.native;
  return made;
}

function describeSObjects(ctx: NativeContext, names: Value, option?: Value): Value {
  if (names?.t !== 'Ref') throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
  const described: Value[] = [];
  for (const item of ctx.items(names) ?? []) {
    const name = item?.t === 'String' ? item.v : undefined;
    const known = name ? globalOf(ctx).byKey.get(name.toLowerCase()) : undefined;
    if (!known && (!name || /__\w+$/.test(name))) {
      throw new ApexException('System.InvalidParameterValueException', `Invalid sobject provided. The Schema.describeSObject() methods does not support the ${name ?? 'null'} sobject as a parameter. The sobject provided does not exist.`);
    }
    described.push(withOption(describeNamed(ctx, known ?? name, false), option));
  }
  return ctx.listOf(DESCRIBE, described);
}

function recordTypes(ctx: NativeContext, described: SObjectDescribe): RecordType[] {
  const d = accessView(orgRun(ctx), ctx).recordTypes(described);
  if (!d.recordTypes) throw new NotImplementedError(`the record types of ${d.name}, which the schema lacks`, ctx.loc, 'project-data');
  return inDescribeOrder(d.recordTypes);
}

function recordTypeMap(ctx: NativeContext, d: SObjectDescribe, key: (rt: RecordType) => string | undefined): Value {
  return ctx.mapOf('String', RECORD_TYPE_INFO, recordTypes(ctx, d).map((rt) => {
    const k = key(rt);
    if (k === undefined) throw new NotImplementedError(`the Id of record type ${rt.developerName}, which the schema lacks`, ctx.loc, 'project-data');
    return [string(k), ref({ type: { name: RECORD_TYPE_INFO, args: [] }, fields: new Map(), native: rt })];
  }));
}

function objectFlag(name: string, get: (d: SObjectDescribe) => true | undefined, op?: ObjectOp) {
  return {
    params: [],
    returns: 'Boolean',
    impl: (ctx: NativeContext, self: Value) => boolean(!apexRefuses(describeOf(self), name) && !!get(describeOf(self)) && (!op || accessView(orgRun(ctx), ctx).canObject(describeOf(self), op))),
  };
}

function tokenOf(self: Value): SObjectFieldState {
  const t = self?.t === 'Ref' ? sobjectFieldOf(self.v) : undefined;
  if (!t) throw new Error('SObjectField method on a value that is no SObjectField');
  return t;
}

export const describeClasses = defineNativeClasses({
  name: 'apex-classes/describe',
  register(r) {
    r.defineClass('SObjectDescribeOptions', { namespace: 'Schema', enumValues: ['DEFAULT', 'FULL', 'DEFERRED'] });
    r.defineClass('FieldDescribeOptions', { namespace: 'Schema', enumValues: ['DEFAULT', 'FULL_DESCRIBE'], nullNamesNoConstant: true });

    r.defineClass('Schema', {
      namespace: 'System',
      statics: {
        describeSObjects: [
          { params: ['List<String>'], returns: `List<${DESCRIBE}>`, impl: (ctx, [names]) => describeSObjects(ctx, names!) },
          { params: ['List<String>', 'Schema.SObjectDescribeOptions'], returns: `List<${DESCRIBE}>`, impl: (ctx, [names, option]) => describeSObjects(ctx, names!, option ?? null) },
        ],
        getGlobalDescribe: {
          params: [],
          returns: 'Map<String, Schema.SObjectType>',
          impl: globalDescribe,
        },
      },
    });

    r.defineClass('SObjectType', {
      heapSize: () => 0,
      json: unsupportedInJson('Apex Type unsupported in JSON: Schema.SObjectType'),
      namespace: 'Schema',
      staticLookup: (ctx, name) => {
        const tokens = /^(.+)\.fields$/i.exec(name)?.[1];
        if (tokens) return ctx.sobject(tokens, { describing: true }) ? { type: FIELDS, value: fieldsValue(ctx.sobject(tokens, { describing: true })!, 'token') } : undefined;
        return ctx.sobject(name, { describing: true }) ? { type: DESCRIBE, value: describeNamed(ctx, name, true) } : undefined;
      },
      memberLookup: (ctx, self, name) => (name.toLowerCase() === 'fields' ? { type: FIELDS, value: fieldsValue(describeOf(describeValue(ctx, ref(self))), 'token') } : undefined),
      instance: {
        newSObject: [
          { params: [], returns: 'SObject', impl: (ctx, self) => newOfType(ctx, self, []) },
          { params: ['Id'], returns: 'SObject', impl: (ctx, self, args) => newOfType(ctx, self, args) },
          { params: ['Id', 'Boolean'], returns: 'SObject', impl: (ctx, self, args) => newOfType(ctx, self, args) },
        ],
        getDescribe: [
          { params: [], returns: DESCRIBE, impl: (ctx, self) => describeValue(ctx, self) },
          { params: ['Schema.SObjectDescribeOptions'], returns: DESCRIBE, impl: (ctx, self, [option]) => withOption(describeValue(ctx, self), option ?? null) },
        ],
      },
    });

    r.defineClass('SObjectField', {
      heapSize: () => 0,
      json: unsupportedInJson('Apex Type unsupported in JSON: Schema.SObjectField'),
      namespace: 'Schema',
      memberLookup: (ctx, self, name) => {
        const t = self.native as SObjectFieldState;
        const share = t.field.toLowerCase() === 'rowcause' ? ctx.sobject(t.sobject) : undefined;
        const reason = share && sharingReason(share, name);
        return reason ? { type: 'String', value: string(reason) } : undefined;
      },
      instance: {
        toString: { params: [], returns: 'String', impl: (_: NativeContext, self: Value) => string(tokenOf(self).field) },
        equals: { params: ['Object'], returns: 'Boolean', impl: (_, self, [other]) => {
            const o = other?.t === 'Ref' ? sobjectFieldOf(other.v) : undefined;
            const t = tokenOf(self);
            return boolean(!!o && o.sobject.toLowerCase() === t.sobject.toLowerCase() && o.field.toLowerCase() === t.field.toLowerCase());
          } },
        hashCode: { params: [], returns: 'Integer', impl: (_, self) => integer(javaHash(`${tokenOf(self).sobject}.${tokenOf(self).field}`.toLowerCase())) },
        getDescribe: [
          { params: [], returns: FIELD_DESCRIBE, impl: (ctx, self) => fieldDescribeValue(ctx, tokenOf(self).sobject, tokenOf(self).field) },
          { params: ['Schema.FieldDescribeOptions'], returns: FIELD_DESCRIBE, impl: (ctx, self, [option]) => {
              if (!option) throw nullArgumentAt(1);
              return fieldDescribeValue(ctx, tokenOf(self).sobject, tokenOf(self).field, enumConstant((option as { v: ApexObject }).v)?.name === 'FULL_DESCRIBE');
            } },
        ],
      },
    });

    r.defineClass('DescribeSObjectResult', {
      namespace: 'Schema',
      json: (ctx, self) => {
        const option = DESCRIBE_OPTIONS.get(self);
        if (option === null) throw new NotImplementedError('JSON.serialize of a describe asked with a null option', ctx.loc);
        return describeJson(ctx, self.native as SObjectDescribe, option ?? 'DEFERRED');
      },
      fields: { fields: FIELDS, fieldSets: FIELD_SETS },
      ...readAsProperties('DescribeSObjectResult', {
        ...identityMethods((self) => describeOf(self).name.toLowerCase()),
        getKeyPrefix: { params: [], returns: 'String', impl: (_: NativeContext, self: Value) => (describeOf(self).keyPrefix ? string(describeOf(self).keyPrefix!) : null) },
        getName: { params: [], returns: 'String', impl: (_, self) => string(describeOf(self).name) },
        getLocalName: { params: [], returns: 'String', impl: (ctx, self) => localNameOf(ctx, listed(ctx, describeOf(self), 'getLocalName').name) },
        getLabel: { params: [], returns: 'String', impl: (ctx, self) => {
            const l = objectLabel(ctx, describeOf(self), false);
            if (l === undefined) throw new NotImplementedError(`the label of ${describeOf(self).name}, which the schema lacks`, ctx.loc, 'project-data');
            return string(l);
          } },
        getLabelPlural: { params: [], returns: 'String', impl: (ctx, self) => {
            const l = objectLabel(ctx, describeOf(self), true);
            if (l === undefined) throw new NotImplementedError(`the plural label of ${describeOf(self).name}, which the schema lacks`, ctx.loc, 'project-data');
            return string(l);
          } },
        isCustom: { params: [], returns: 'Boolean', impl: (_, self) => boolean(isCustomObject(describeOf(self))) },
        isCustomSetting: { params: [], returns: 'Boolean', impl: (_, self) => boolean(!!describeOf(self).customSetting) },
        isFeedEnabled: { params: [], returns: 'Boolean', impl: (ctx, self) => boolean(isFeedEnabled(describeOf(self), (name) => ctx.sobject(name) !== undefined)) },
        isDeprecatedAndHidden: { params: [], returns: 'Boolean', impl: () => boolean(false) },
        isAccessible: { params: [], returns: 'Boolean', impl: (ctx, self) => boolean(!describeOf(self).describedOnly && accessView(orgRun(ctx), ctx).canObject(describeOf(self), 'read')) },
        isQueryable: objectFlag('isQueryable', (d) => d.queryable),
        isCreateable: objectFlag('isCreateable', (d) => d.createable, 'create'),
        isUpdateable: objectFlag('isUpdateable', (d) => d.updateable, 'edit'),
        isDeletable: objectFlag('isDeletable', (d) => d.deletable, 'delete'),
        isSearchable: { params: [], returns: 'Boolean', impl: (ctx, self) => boolean(isSearchable(describeOf(self), ctx.loc)) },
        isMergeable: { params: [], returns: 'Boolean', impl: (_, self) => boolean(isMergeable(describeOf(self))) },
        isUndeletable: { params: [], returns: 'Boolean', impl: (_, self) => boolean(isUndeletable(describeOf(self))) },
        getSObjectType: { params: [], returns: 'Schema.SObjectType', impl: (ctx, self) => sobjectTypeValue(listed(ctx, describeOf(self), 'getSObjectType').name) },
        getChildRelationships: { params: [], returns: 'List<Schema.ChildRelationship>', impl: (ctx, self) => childRelationshipsValue(ctx, describeOf(self)) },
        getRecordTypeInfosByDeveloperName: { params: [], returns: `Map<String,${RECORD_TYPE_INFO}>`, impl: (ctx, self) => recordTypeMap(ctx, describeOf(self), (rt) => rt.developerName) },
        getRecordTypeInfosByName: { params: [], returns: `Map<String,${RECORD_TYPE_INFO}>`, impl: (ctx, self) => recordTypeMap(ctx, describeOf(self), (rt) => rt.name) },
        getRecordTypeInfos: {
          params: [],
          returns: `List<${RECORD_TYPE_INFO}>`,
          impl: (ctx, self) => {
            return ctx.listOf(RECORD_TYPE_INFO, recordTypes(ctx, describeOf(self)).map((rt) => ref({ type: { name: RECORD_TYPE_INFO, args: [] }, fields: new Map(), native: rt })));
          },
        },
        getRecordTypeInfosById: { params: [], returns: `Map<Id,${RECORD_TYPE_INFO}>`, impl: (ctx, self) => recordTypeMap(ctx, describeOf(self), (rt) => rt.id) },
      }, UNANSWERED),
    });

    r.defineClass('RecordTypeInfo', {
      namespace: 'Schema',
      ...readAsProperties('RecordTypeInfo', {
        getDeveloperName: { params: [], returns: 'String', impl: (_, self) => string(recordTypeOf(self).developerName) },
        getName: { params: [], returns: 'String', impl: (_, self) => string(recordTypeOf(self).name) },
        getRecordTypeId: { params: [], returns: 'Id', impl: (ctx, self) => {
            const id = recordTypeOf(self).id;
            if (!id) throw new NotImplementedError(`the Id of record type ${recordTypeOf(self).developerName}, which the schema lacks`, ctx.loc, 'project-data');
            return string(id);
          } },
        isMaster: { params: [], returns: 'Boolean', impl: (_, self) => boolean(!!recordTypeOf(self).master) },
        isActive: { params: [], returns: 'Boolean', impl: (_, self) => boolean(!!recordTypeOf(self).active) },
        isAvailable: { params: [], returns: 'Boolean', impl: (_, self) => boolean(isRecordTypeAvailable(recordTypeOf(self))) },
        isDefaultRecordTypeMapping: { params: [], returns: 'Boolean', impl: (_, self) => boolean(!!recordTypeOf(self).default) },
      }),
    });
  },
});
