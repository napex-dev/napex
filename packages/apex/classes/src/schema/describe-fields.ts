// Schema field describes (cases describe/005-009, 012): DescribeFieldResult getters, picklist entries, DisplayType and the `fields` of a DescribeSObjectResult, from the org's schema.

import { programOf } from '@napex/apex-model/host';
import { describedDefault } from '@napex/org/formulas';
import { noteReferenced, displayTypeName, soapTypeName, filterableType, sortableType, groupableType, isCustomField, isCalculatedField, fieldLength, relationshipOrder } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';
import { identityMethods } from './describe-identity.ts';
import { lackingIn, NotImplementedError, boolean, defineNativeClasses, findField, integer, ref, sobjectFieldValue, sobjectTypeValue, string, type ApexObject, type FieldDescribe, type NativeContext, type SObjectDescribe, type Value } from '@napex/apex-model';
import { foldedMap } from '@napex/apex-values';
import { accessView, takesFieldPermissions, undescribed, unseen } from '@napex/org/access';
import { readAsProperties } from './describe-properties.ts';
import { fieldLabel } from './describe-translations.ts';

export const FIELD_DESCRIBE = 'Schema.DescribeFieldResult';
export const FIELDS = 'Schema.SObjectTypeFields';
const PICKLIST_ENTRY = 'Schema.PicklistEntry';
const SOBJECT_FIELD = 'Schema.SObjectField';

type FieldInfo = { sobject: string; field: FieldDescribe; full?: boolean };
type Entry = NonNullable<FieldDescribe['picklist']>[number];
type FieldsState = { describe: SObjectDescribe; staticForm: boolean | 'token' };

const objectOf = (ctx: NativeContext, name: string) => ctx.sobject(name) ?? ctx.sobject(name, { describing: true, unlisted: true });
const fieldOf = (self: Value) => (self as { t: 'Ref'; v: { native: FieldInfo } }).v.native;
const entryOf = (self: Value) => (self as { t: 'Ref'; v: { native: Entry } }).v.native;

export function fieldDescribeValue(ctx: NativeContext, sobject: string, fieldName: string, full = false): Value {
  const d = objectOf(ctx, sobject);
  const field = d && findField(d, fieldName);
  if (!field) throw new NotImplementedError(`the describe of ${sobject}.${fieldName}, which the schema lacks`, ctx.loc, lackingIn(`${sobject}.${fieldName}`));
  return ref({ type: { name: FIELD_DESCRIBE, args: [] }, fields: new Map(), native: { sobject: d.name, field, full } satisfies FieldInfo });
}

export function fieldsValue(d: SObjectDescribe, staticForm: boolean | 'token'): Value {
  return ref({ type: { name: FIELDS, args: [] }, fields: new Map(), native: { describe: d, staticForm } satisfies FieldsState });
}

const DISPLAY_TYPES = ['STRING', 'BOOLEAN', 'DOUBLE', 'INTEGER', 'PERCENT', 'CURRENCY', 'DATE', 'DATETIME', 'TIME', 'PICKLIST', 'MULTIPICKLIST', 'DATACATEGORYGROUPREFERENCE', 'BASE64', 'ID', 'REFERENCE', 'TEXTAREA', 'PHONE', 'COMBOBOX', 'URL', 'EMAIL', 'ANYTYPE', 'LOCATION', 'ENCRYPTEDSTRING', 'COMPLEXVALUE', 'ADDRESS', 'SOBJECT', 'LONG', 'JSON', 'FLOATARRAY', 'TEXTARRAY'];
const SOAP_TYPES = ['ADDRESS', 'ANYTYPE', 'BASE64BINARY', 'BOOLEAN', 'CHANGE_EVENT_HEADER', 'DATE', 'DATETIME', 'DOUBLE', 'ID', 'INTEGER', 'JSON', 'JUNCTION_ID_LIST_NAMES', 'LOCATION', 'LONG', 'RECORD_TYPES_SUPPORTED', 'RELATIONSHIP_REFERENCE_TO', 'SEARCH_LAYOUT_BUTTONS_DISPLAYED', 'SEARCH_LAYOUT_FIELDS_DISPLAYED', 'STRING', 'STRING_LIST', 'TIME'];

export function displayTypeOf(ctx: NativeContext, sobject: string, field: FieldDescribe): Value {
  const name = displayTypeName(field);
  if (!name) throw new NotImplementedError(`the display type of ${sobject}.${field.name}, a ${field.type} field`, ctx.loc);
  return ctx.enumValue('DisplayType', name);
}

export function localNameOf(ctx: NativeContext, name: string): Value {
  const own = `${ctx.callerNamespace() ?? ''}__`;
  return string(own !== '__' && name.toLowerCase().startsWith(own.toLowerCase()) ? name.slice(own.length) : name);
}

const UNANSWERED = {
  aggregatable: 'Boolean',
  aiPredictionField: 'Boolean',
  byteLength: 'Integer',
  calculatedFormula: 'String',
  controller: SOBJECT_FIELD,
  dataTranslationEnabled: 'Boolean',
  dependentPicklist: 'Boolean',
  displayLocationInDecimal: 'Boolean',
  filteredLookupInfo: 'Schema.FilteredLookupInfo',
  formulaTreatNullNumberAsZero: 'Boolean',
  highScaleNumber: 'Boolean',
  htmlFormatted: 'Boolean',
  mask: 'String',
  maskType: 'String',
  queryByDistance: 'Boolean',
  referenceTargetField: 'String',
  restrictedDelete: 'Boolean',
  searchPrefilterable: 'Boolean',
  writeRequiresMasterRead: 'Boolean',
};

function flag(name: string, get: (f: FieldDescribe, ctx: NativeContext, d: SObjectDescribe | undefined) => boolean) {
  return { params: [], returns: 'Boolean', impl: (ctx: NativeContext, self: Value) => { const { sobject, field } = fieldOf(self); return boolean(get(field, ctx, objectOf(ctx, sobject))); } };
}

function typeFlag(name: string, allows: (f: FieldDescribe) => boolean) {
  return flag(name, (f, ctx) => !unseen(programOf(ctx), f) && allows(f));
}

function typeList(ctx: NativeContext, element: string, items: Value[]): Value {
  const list = ctx.construct({ name: 'List', args: [{ name: element, args: [] }] }, []);
  for (const item of items) ctx.call(list, 'add', [item]);
  return list;
}

function shownFields(ctx: NativeContext, d: SObjectDescribe): FieldDescribe[] {
  if (d.partial) throw new NotImplementedError(`the fields of ${d.name}, which the schema lists only in part`, ctx.loc, 'project-data');
  return d.fields.filter((f) => !undescribed(programOf(ctx), f));
}

export const describeFieldsClasses = defineNativeClasses({
  name: 'apex-classes/describe-fields',
  register(r) {
    r.defineClass('DisplayType', { namespace: 'Schema', enumValues: DISPLAY_TYPES });

    r.defineClass('SoapType', { namespace: 'Schema', enumValues: SOAP_TYPES });

    r.defineClass('DescribeFieldResult', {
      namespace: 'Schema',
      ...readAsProperties('DescribeFieldResult', {
        isPermissionable: flag('isPermissionable', (f, ctx, d) => !d!.describedOnly && takesFieldPermissions(ctx.loc, d!, f)),
        ...identityMethods((self) => `${fieldOf(self).sobject}.${fieldOf(self).field.name}`.toLowerCase(), (self) => !!fieldOf(self).full),
        getName: { params: [], returns: 'String', impl: (_, self) => string(fieldOf(self).field.name) },
        getLocalName: { params: [], returns: 'String', impl: (ctx, self) => localNameOf(ctx, fieldOf(self).field.name) },
        getSoapType: { params: [], returns: 'Schema.SoapType', impl: (ctx, self) => {
            const { sobject, field } = fieldOf(self);
            const name = soapTypeName(field);
            if (!name) throw new NotImplementedError(`the SOAP type of ${sobject}.${field.name}, a ${field.type} field`, ctx.loc);
            return ctx.enumValue('SoapType', name);
          } },
        isNameField: flag('isNameField', (f) => !!f.nameField),
        getSObjectField: { params: [], returns: SOBJECT_FIELD, impl: (_, self) => sobjectFieldValue(fieldOf(self).sobject, fieldOf(self).field.name) },
        getSObjectType: { params: [], returns: 'Schema.SObjectType', impl: (_, self) => sobjectTypeValue(fieldOf(self).sobject) },
        isNamePointing: { params: [], returns: 'Boolean', impl: (ctx, self) => {
            const { sobject, field } = fieldOf(self);
            if (field.namePointingUnrecorded) throw new NotImplementedError(`isNamePointing() of ${sobject}.${field.name}`, ctx.loc);
            return boolean(!!field.namePointing);
          } },
        getLength: { params: [], returns: 'Integer', impl: (_, self) => integer(fieldLength(fieldOf(self).field)) },
        getScale: { params: [], returns: 'Integer', impl: (_, self) => integer(fieldOf(self).field.scale ?? 0) },
        getDigits: { params: [], returns: 'Integer', impl: (ctx, self) => {
            const { sobject, field } = fieldOf(self);
            if (field.digits === undefined && /^(int|integer|long)$/i.test(field.type)) throw new NotImplementedError(`the digits of ${sobject}.${field.name}, which the schema lacks`, ctx.loc, 'project-data');
            return integer(field.digits ?? 0);
          } },
        getPrecision: { params: [], returns: 'Integer', impl: (_, self) => integer(fieldOf(self).field.precision ?? 0) },
        getLabel: { params: [], returns: 'String', impl: (ctx, self) => {
            const { sobject, field } = fieldOf(self);
            const label = fieldLabel(ctx, objectOf(ctx, sobject)!, field.name, field.label);
            if (label === undefined) throw new NotImplementedError(`the label of ${sobject}.${field.name}, which the schema lacks`, ctx.loc, 'project-data');
            return string(label);
          } },
        getInlineHelpText: { params: [], returns: 'String', impl: (_, self) => {
            const { field } = fieldOf(self);
            return field.inlineHelpText !== undefined ? string(field.inlineHelpText) : null;
          } },
        getType: { params: [], returns: 'Schema.DisplayType', impl: (ctx, self) => displayTypeOf(ctx, fieldOf(self).sobject, fieldOf(self).field) },
        getRelationshipOrder: { params: [], returns: 'Integer', impl: (ctx, self) => {
            const { sobject, field } = fieldOf(self);
            const order = relationshipOrder(objectOf(ctx, sobject), field, ctx.loc);
            return order === null ? null : integer(order);
          } },
        isCascadeDelete: { params: [], returns: 'Boolean', impl: (_, self) => boolean(!!fieldOf(self).field.cascadeDelete && !fieldOf(self).field.cascadeUndescribed) },
        getCompoundFieldName: { params: [], returns: 'String', impl: (ctx, self) => {
            const { sobject, field } = fieldOf(self);
            const { compoundFieldName, compoundFieldUnrecorded } = field;
            if (compoundFieldUnrecorded) throw new NotImplementedError(`the compound field of ${sobject}.${field.name}`, ctx.loc);
            return compoundFieldName ? string(compoundFieldName) : null;
          } },
        getRelationshipName: { params: [], returns: 'String', impl: (_, self) => (fieldOf(self).field.relationshipName ? string(fieldOf(self).field.relationshipName!) : null) },
        getReferenceTo: { params: [], returns: 'List<Schema.SObjectType>', impl: (ctx, self) => {
            const targets = fieldOf(self).field.referenceTo ?? [];
            noteReferenced(orgRun(ctx), targets);
            return typeList(ctx, 'Schema.SObjectType', targets.map(sobjectTypeValue));
          } },
        getPicklistValues: { params: [], returns: `List<${PICKLIST_ENTRY}>`, impl: (ctx, self) => {
            const { sobject, field } = fieldOf(self);
            const picklist = /^(multi)?picklist$/i.test(field.type);
            if (picklist && !field.picklist) throw new NotImplementedError(`the picklist values of ${sobject}.${field.name}, which the schema lacks`, ctx.loc, 'project-data');
            return typeList(ctx, PICKLIST_ENTRY, (picklist ? field.picklist! : []).map((e) => ref({ type: { name: PICKLIST_ENTRY, args: [] }, fields: new Map(), native: e })));
          } },
        getDefaultValue: { params: [], returns: 'Object', impl: (ctx, self) => describedDefault(fieldOf(self).sobject, fieldOf(self).field, ctx.loc) },
        getDefaultValueFormula: { params: [], returns: 'String', impl: (_ctx, self) => {
            const { defaultValueFormula } = fieldOf(self).field;
            return defaultValueFormula ? string(defaultValueFormula) : null;
          } },
        isNillable: flag('isNillable', (f) => !!f.nillable),
        isRestrictedPicklist: flag('isRestrictedPicklist', (f) => !!f.restrictedPicklist),
        isCreateable: flag('isCreateable', (f, ctx, d) => (d ? accessView(orgRun(ctx), ctx).writable(d, f, 'create') : !!f.createable)),
        isUpdateable: flag('isUpdateable', (f, ctx, d) => (d ? accessView(orgRun(ctx), ctx).writable(d, f, 'update') : !!f.updateable)),
        isAccessible: flag('isAccessible', (f, ctx, d) => !d?.describedOnly && !unseen(programOf(ctx), f) && (!d || accessView(orgRun(ctx), ctx).canField(d, f, 'read', true))),
        isFilterable: typeFlag('isFilterable', filterableType),
        isSortable: typeFlag('isSortable', sortableType),
        isGroupable: typeFlag('isGroupable', groupableType),
        isCustom: flag('isCustom', isCustomField),
        isExternalId: flag('isExternalId', (f) => !!f.externalId),
        isUnique: flag('isUnique', (f) => !!f.unique),
        isCaseSensitive: flag('isCaseSensitive', (f) => !!f.caseSensitive),
        isAutoNumber: flag('isAutoNumber', (f) => !!f.autoNumber),
        isCalculated: flag('isCalculated', isCalculatedField),
        isDefaultedOnCreate: flag('isDefaultedOnCreate', (f) => !!f.defaultedOnCreate),
        isIdLookup: flag('isIdLookup', (f) => !!f.idLookup),
        isEncrypted: { params: [], returns: 'Boolean', impl: (ctx, self) => {
            const { sobject, field } = fieldOf(self);
            if (field.type.toLowerCase() === 'encryptedstring') throw new NotImplementedError(`isEncrypted of ${sobject}.${field.name}, an encrypted text field`, ctx.loc);
            return boolean(false);
          } },
        isDeprecatedAndHidden: flag('isDeprecatedAndHidden', () => false),
      }, UNANSWERED),
    });

    r.defineClass('PicklistEntry', {
      namespace: 'Schema',
      ...readAsProperties('PicklistEntry', {
        ...identityMethods((self) => `${entryOf(self).value}|${entryOf(self).label}|${entryOf(self).active}|${entryOf(self).default}`),
        getValue: { params: [], returns: 'String', impl: (_, self) => string(entryOf(self).value) },
        getLabel: { params: [], returns: 'String', impl: (_, self) => string(entryOf(self).label) },
        isActive: { params: [], returns: 'Boolean', impl: (_, self) => boolean(!!entryOf(self).active) },
        isDefaultValue: { params: [], returns: 'Boolean', impl: (_, self) => boolean(!!entryOf(self).default) },
      }),
    });

    r.defineClass('SObjectTypeFields', {
      namespace: 'Schema',
      instance: {
        getMap: { params: [], returns: `Map<String,${SOBJECT_FIELD}>`, impl: (ctx, self) => {
            const d = ((self as { t: 'Ref'; v: ApexObject }).v.native as FieldsState).describe;
            const entries: [Value, Value][] = shownFields(ctx, d).map((f) => [string(f.name.toLowerCase()), sobjectFieldValue(d.name, f.name)]);
            return foldedMap(ctx, { name: 'String', args: [] }, { name: SOBJECT_FIELD, args: [] }, entries);
          } },
      },
      memberLookup: (ctx, self, name) => {
        const state = self.native as FieldsState;
        const field = state.staticForm ? findField(state.describe, name) : undefined;
        if (field && !unseen(programOf(ctx), field) && state.staticForm === 'token') return { type: SOBJECT_FIELD, value: sobjectFieldValue(state.describe.name, field.name) };
        return field && !unseen(programOf(ctx), field) ? { type: FIELD_DESCRIBE, value: fieldDescribeValue(ctx, state.describe.name, field.name) } : undefined;
      },
    });
  },
});
