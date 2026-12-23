// Schema field describes (cases describe/005-009, 012): DescribeFieldResult getters, picklist entries, DisplayType and the `fields` of a DescribeSObjectResult, from the org's mirror.

import { defaultReadsRecordType } from './formula.ts';
import { noteReferenced } from './referenced-objects.ts';
import { identityMethods } from './describe-identity.ts';
import { Decimal, NotImplementedError, localName, boolean, decimal, definePlugin, findField, integer, ref, sobjectFieldValue, sobjectTypeValue, string, type ApexObject, type FieldDescribe, type NativeContext, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { foldedMap } from './collections.ts';
import { accessView } from './access-view.ts';
import { takesFieldPermissions } from './permissionable-fields.ts';
import { fieldLabel } from './describe-translations.ts';

export const FIELD_DESCRIBE = 'Schema.DescribeFieldResult';
export const FIELDS = 'Schema.SObjectTypeFields';
const PICKLIST_ENTRY = 'Schema.PicklistEntry';
const SOBJECT_FIELD = 'Schema.SObjectField';

type FieldInfo = { sobject: string; field: FieldDescribe };
type Entry = NonNullable<FieldDescribe['picklist']>[number];
/** `staticForm` `'token'`: `Contact.fields`, whose `fields.Name` is the field's token, not its describe (case describe/123). */
type FieldsState = { describe: SObjectDescribe; staticForm: boolean | 'token' };

const fieldOf = (self: Value) => (self as { t: 'Ref'; v: { native: FieldInfo } }).v.native;
const entryOf = (self: Value) => (self as { t: 'Ref'; v: { native: Entry } }).v.native;

/** The describe result of one field. */
export function fieldDescribeValue(ctx: NativeContext, sobject: string, fieldName: string): Value {
  const d = ctx.sobject(sobject);
  const field = d && findField(d, fieldName);
  if (!field) throw new NotImplementedError(`the describe of ${sobject}.${fieldName}, which the schema lacks`, ctx.loc);
  return ref({ type: { name: FIELD_DESCRIBE, args: [] }, fields: new Map(), native: { sobject: d.name, field } satisfies FieldInfo });
}

/** The `fields` of a describe. In the static form (`SObjectType.Account.fields`) `fields.Name` is a field describe. */
export function fieldsValue(d: SObjectDescribe, staticForm: boolean | 'token'): Value {
  return ref({ type: { name: FIELDS, args: [] }, fields: new Map(), native: { describe: d, staticForm } satisfies FieldsState });
}

// The mirror's field type to Schema.DisplayType.
// In the order the org lists them (case describe/140).
const DISPLAY_TYPES = ['STRING', 'BOOLEAN', 'DOUBLE', 'INTEGER', 'PERCENT', 'CURRENCY', 'DATE', 'DATETIME', 'TIME', 'PICKLIST', 'MULTIPICKLIST', 'DATACATEGORYGROUPREFERENCE', 'BASE64', 'ID', 'REFERENCE', 'TEXTAREA', 'PHONE', 'COMBOBOX', 'URL', 'EMAIL', 'ANYTYPE', 'LOCATION', 'ENCRYPTEDSTRING', 'COMPLEXVALUE', 'ADDRESS', 'SOBJECT', 'LONG', 'JSON', 'FLOATARRAY', 'TEXTARRAY'];
const DISPLAY_BY_TYPE: Record<string, string> = { int: 'INTEGER', double: 'DOUBLE', long: 'LONG', string: 'STRING', boolean: 'BOOLEAN', id: 'ID', reference: 'REFERENCE', picklist: 'PICKLIST', multipicklist: 'MULTIPICKLIST', currency: 'CURRENCY', percent: 'PERCENT', date: 'DATE', datetime: 'DATETIME', time: 'TIME', textarea: 'TEXTAREA', phone: 'PHONE', email: 'EMAIL', url: 'URL', base64: 'BASE64', combobox: 'COMBOBOX', address: 'ADDRESS', anytype: 'ANYTYPE', location: 'LOCATION', encryptedstring: 'ENCRYPTEDSTRING' };

/** Whether the building user cannot see the field: the schema marks it hidden and the run models that user (a recorded org's schema). A project's run has no building user: every field is visible. */
export function unseen(ctx: NativeContext, f: FieldDescribe): boolean {
  return !!f.hidden && ctx.hidesFields();
}

// The mirror's field type to Schema.SoapType (case describe/016). Types no case has recorded are gaps.
const SOAP_BY_TYPE: Record<string, string> = { string: 'STRING', textarea: 'STRING', phone: 'STRING', url: 'STRING', email: 'STRING', picklist: 'STRING', id: 'ID', reference: 'ID', boolean: 'BOOLEAN', datetime: 'DATETIME', date: 'DATE', int: 'INTEGER', double: 'DOUBLE', currency: 'DOUBLE', percent: 'DOUBLE' };
const SOAP_TYPES = ['ANYTYPE', 'BASE64BINARY', 'BOOLEAN', 'DATE', 'DATETIME', 'DOUBLE', 'ID', 'INTEGER', 'STRING', 'TIME'];

/** The Schema.DisplayType constant of a field. */
export function displayTypeOf(ctx: NativeContext, sobject: string, field: FieldDescribe): Value {
  const name = DISPLAY_BY_TYPE[field.type.toLowerCase()];
  if (!name) throw new NotImplementedError(`the display type of ${sobject}.${field.name}, a ${field.type} field`, ctx.loc);
  return ctx.enumValue('DisplayType', name);
}

/** The API name without the prefix of the namespace the calling code is in (`ns__Field__c` gives `Field__c` there, and stays whole elsewhere). The scratch org has no namespace to record it against: this is the documented behaviour (docs/explanation/design/principles.md), as NPSP's trigger handlers use it. */
export function localNameOf(ctx: NativeContext, name: string): Value {
  return string(localName(name, ctx.callerNamespace()));
}

/** The properties of a field describe: the getter each reads, and its type (cases describe/183, 203). */
const PROPERTIES = new Map<string, [getter: string, type: string]>([
  ['name', ['getName', 'String']],
  ['label', ['getLabel', 'String']],
  ['localname', ['getLocalName', 'String']],
  ['type', ['getType', 'Schema.DisplayType']],
  ['referenceto', ['getReferenceTo', 'List<Schema.SObjectType>']],
  ['relationshipname', ['getRelationshipName', 'String']],
  ['length', ['getLength', 'Integer']],
  ['custom', ['isCustom', 'Boolean']],
  ['nillable', ['isNillable', 'Boolean']],
  ['createable', ['isCreateable', 'Boolean']],
  ['updateable', ['isUpdateable', 'Boolean']],
  ['accessible', ['isAccessible', 'Boolean']],
  ['calculated', ['isCalculated', 'Boolean']],
  ['idlookup', ['isIdLookup', 'Boolean']],
  ['encrypted', ['isEncrypted', 'Boolean']],
  ['deprecatedandhidden', ['isDeprecatedAndHidden', 'Boolean']],
  ['permissionable', ['isPermissionable', 'Boolean']],
]);

function flag(name: string, get: (f: FieldDescribe, ctx: NativeContext, d: SObjectDescribe | undefined) => boolean) {
  return { params: [], returns: 'Boolean', impl: (ctx: NativeContext, self: Value) => { const { sobject, field } = fieldOf(self); return boolean(get(field, ctx, ctx.sobject(sobject))); } };
}

// What the platform lets a query do with a field, by its type (cases describe/014). Long text, binary and
// encrypted values cannot be filtered; they and addresses, multi-select lists cannot be sorted; numbers,
// currency, dates with a time and long text cannot be grouped.
const NOT_FILTERABLE = new Set(['textarea', 'base64', 'encryptedstring']);
const NOT_SORTABLE = new Set(['textarea', 'address', 'base64', 'encryptedstring', 'multipicklist', 'location', 'complexvalue', 'anytype']);
const NOT_GROUPABLE = new Set(['textarea', 'address', 'base64', 'encryptedstring', 'multipicklist', 'location', 'complexvalue', 'anytype', 'double', 'currency', 'percent', 'datetime']);

function typeFlag(name: string, not: Set<string>) {
  return flag(name, (f, ctx) => !unseen(ctx, f) && !(not.has(f.type.toLowerCase()) && !(f.type.toLowerCase() === 'textarea' && f.length !== undefined && f.length <= 255)));
}

function typeList(ctx: NativeContext, element: string, items: Value[]): Value {
  const list = ctx.construct({ name: 'List', args: [{ name: element, args: [] }] }, []);
  for (const item of items) ctx.call(list, 'add', [item]);
  return list;
}

/** The fields a describe shows: the building user's, so not the hidden ones when the run models that user (docs/explanation/design/language.md). */
function shownFields(ctx: NativeContext, d: SObjectDescribe): FieldDescribe[] {
  if (d.partial) throw new NotImplementedError(`the fields of ${d.name}, which the schema lists only in part`, ctx.loc);
  return d.fields.filter((f) => !unseen(ctx, f));
}

export const describeFieldsPlugin = definePlugin({
  name: 'stdlib/describe-fields',
  register(r) {
    r.defineClass('DisplayType', { namespace: 'Schema', enumValues: DISPLAY_TYPES });

    r.defineClass('SoapType', { namespace: 'Schema', enumValues: SOAP_TYPES });

    r.defineClass('DescribeFieldResult', {
      namespace: 'Schema',
      // `Schema.SObjectType.Account.fields.Name.name` and `.type`: the getters read as members (cases describe/142, 203).
      memberLookup: (ctx, self, name) => {
        const property = PROPERTIES.get(name.toLowerCase());
        return property ? { type: property[1], value: ctx.call(ref(self), property[0], []) } : undefined;
      },
      instance: {
        isPermissionable: flag('isPermissionable', (f, ctx, d) => takesFieldPermissions(ctx, d!, f)),
        ...identityMethods((self) => `${fieldOf(self).sobject}.${fieldOf(self).field.name}`.toLowerCase()),
        getName: { params: [], returns: 'String', impl: (_, self) => string(fieldOf(self).field.name) },
        getLocalName: { params: [], returns: 'String', impl: (ctx, self) => localNameOf(ctx, fieldOf(self).field.name) },
        getSoapType: { params: [], returns: 'Schema.SoapType', impl: (ctx, self) => {
            const { sobject, field } = fieldOf(self);
            const name = SOAP_BY_TYPE[field.type.toLowerCase()];
            if (!name) throw new NotImplementedError(`the SOAP type of ${sobject}.${field.name}, a ${field.type} field`, ctx.loc);
            return ctx.enumValue('SoapType', name);
          } },
        isNameField: flag('isNameField', (f) => !!f.nameField),
        getSObjectField: { params: [], returns: SOBJECT_FIELD, impl: (_, self) => sobjectFieldValue(fieldOf(self).sobject, fieldOf(self).field.name) },
        // An Id or a reference field is 18 long on a standard and a custom object (case describe/018).
        getLength: { params: [], returns: 'Integer', impl: (_, self) => {
            const { field } = fieldOf(self);
            // A multi-select picklist is 4099 long, a picklist 255 (describe/120).
            return integer(field.length ?? (/^(id|reference)$/i.test(field.type) ? 18 : /^multipicklist$/i.test(field.type) ? 4099 : /^picklist$/i.test(field.type) ? 255 : 0));
          } },
        getScale: { params: [], returns: 'Integer', impl: (_, self) => integer(fieldOf(self).field.scale ?? 0) },
        getPrecision: { params: [], returns: 'Integer', impl: (_, self) => integer(fieldOf(self).field.precision ?? 0) },
        getLabel: { params: [], returns: 'String', impl: (ctx, self) => {
            const { sobject, field } = fieldOf(self);
            const label = fieldLabel(ctx, ctx.sobject(sobject)!, field.name, field.label);
            if (label === undefined) throw new NotImplementedError(`the label of ${sobject}.${field.name}, which the schema lacks`, ctx.loc);
            return string(label);
          } },
        // describe/101, 102: a field of source has the help text its source gives, else none. A standard field has none: no field of the standard objects of a scratch org has one.
        getInlineHelpText: { params: [], returns: 'String', impl: (_, self) => {
            const { field } = fieldOf(self);
            return field.inlineHelpText !== undefined ? string(field.inlineHelpText) : null;
          } },
        getType: { params: [], returns: 'Schema.DisplayType', impl: (ctx, self) => {
            const { sobject, field } = fieldOf(self);
            const name = DISPLAY_BY_TYPE[field.type.toLowerCase()];
            if (!name) throw new NotImplementedError(`the display type of ${sobject}.${field.name}, a ${field.type} field`, ctx.loc);
            return ctx.enumValue('DisplayType', name);
          } },
        // describe/141: a master-detail field of an object with only that one is the primary relationship (0); every other field has none. A junction's second is unrecorded.
        getRelationshipOrder: { params: [], returns: 'Integer', impl: (ctx, self) => {
            const { sobject, field } = fieldOf(self);
            if (field.type !== 'reference' || !field.cascadeDelete) return null;
            if ((ctx.sobject(sobject)?.fields ?? []).filter((f) => f.type === 'reference' && f.cascadeDelete).length > 1) throw new NotImplementedError(`the relationship order of ${sobject}.${field.name}, an object with two master-detail fields`, ctx.loc);
            return integer(0);
          } },
        isCascadeDelete: { params: [], returns: 'Boolean', impl: (_, self) => boolean(!!fieldOf(self).field.cascadeDelete) },
        getRelationshipName: { params: [], returns: 'String', impl: (_, self) => (fieldOf(self).field.relationshipName ? string(fieldOf(self).field.relationshipName!) : null) },
        getReferenceTo: { params: [], returns: 'List<Schema.SObjectType>', impl: (ctx, self) => {
            const targets = fieldOf(self).field.referenceTo ?? [];
            noteReferenced(ctx, targets);
            return typeList(ctx, 'Schema.SObjectType', targets.map(sobjectTypeValue));
          } },
        getPicklistValues: { params: [], returns: `List<${PICKLIST_ENTRY}>`, impl: (ctx, self) => {
            const { sobject, field } = fieldOf(self);
            const picklist = /^(multi)?picklist$/i.test(field.type);
            if (picklist && !field.picklist) throw new NotImplementedError(`the picklist values of ${sobject}.${field.name}, which the schema lacks`, ctx.loc);
            return typeList(ctx, PICKLIST_ENTRY, (picklist ? field.picklist! : []).map((e) => ref({ type: { name: PICKLIST_ENTRY, args: [] }, fields: new Map(), native: e })));
          } },
        // The default of a checkbox, or the value a custom picklist flags; a default held as formula text describes as null.
        getDefaultValue: { params: [], returns: 'Object', impl: (ctx, self) => {
            const { sobject, field } = fieldOf(self);
            // A text or number field's literal default, a formula default, and a picklist's that reads $RecordType describe as null (cases describe/105, describe/122, dml/361).
            if (field.defaultValueFormula !== undefined && (field.type !== 'picklist' || defaultReadsRecordType(field))) return null;
            if (field.defaultValueFormula !== undefined) throw new NotImplementedError(`the default value of ${sobject}.${field.name}, a formula`, ctx.loc);
            // A custom picklist describes the value it flags as default (case dml/350); a standard one reads null (case dml/141).
            const flagged = field.type === 'picklist' && field.custom ? field.picklist?.find((p) => p.default)?.value : undefined;
            if (flagged !== undefined) return string(flagged);
            const v = field.defaultValue;
            // A checkbox always has a default; the schema leaves a false one out (case describe/103).
            if (v === undefined) return field.type === 'boolean' ? boolean(false) : null;
            return typeof v === 'boolean' ? boolean(v) : typeof v === 'number' ? decimal(Decimal.fromDouble(v)) : string(v);
          } },
        // The default as the formula text, a literal included (`'standard'`, `5`); none for a checkbox or a field without one (case describe/122).
        getDefaultValueFormula: { params: [], returns: 'String', impl: (_ctx, self) => {
            const { defaultValueFormula } = fieldOf(self).field;
            return defaultValueFormula ? string(defaultValueFormula) : null;
          } },
        isNillable: flag('isNillable', (f) => !!f.nillable),
        // Contact.GenderIdentity is unrestricted (case describe/246).
        isRestrictedPicklist: flag('isRestrictedPicklist', (f) => !!f.restrictedPicklist),
        // What the running user's permissions allow (cases tests/Tst_FieldAccess): read-only and hidden fields are not createable or updateable.
        isCreateable: flag('isCreateable', (f, ctx, d) => !!f.createable && (!d || accessView(ctx).canField(d, f, 'edit', true))),
        isUpdateable: flag('isUpdateable', (f, ctx, d) => !!f.updateable && (!d || accessView(ctx).canField(d, f, 'edit', true))),
        isAccessible: flag('isAccessible', (f, ctx, d) => !unseen(ctx, f) && (!d || accessView(ctx).canField(d, f, 'read', true))),
        isFilterable: typeFlag('isFilterable', NOT_FILTERABLE),
        isSortable: typeFlag('isSortable', NOT_SORTABLE),
        isGroupable: typeFlag('isGroupable', NOT_GROUPABLE),
        isCustom: flag('isCustom', (f) => !!f.custom || /__[a-z]+$/i.test(f.name)),
        isExternalId: flag('isExternalId', (f) => !!f.externalId),
        isUnique: flag('isUnique', (f) => !!f.unique),
        isCaseSensitive: flag('isCaseSensitive', (f) => !!f.caseSensitive),
        isAutoNumber: flag('isAutoNumber', (f) => !!f.autoNumber),
        isCalculated: flag('isCalculated', (f) => !!f.calculated || f.formula !== undefined),
        isDefaultedOnCreate: flag('isDefaultedOnCreate', (f) => !!f.defaultedOnCreate),
        isIdLookup: flag('isIdLookup', (f) => !!f.idLookup),
        // No Shield encryption: a field of the classic encrypted type is unrecorded (case describe/203).
        isEncrypted: { params: [], returns: 'Boolean', impl: (ctx, self) => {
            const { sobject, field } = fieldOf(self);
            if (field.type.toLowerCase() === 'encryptedstring') throw new NotImplementedError(`isEncrypted of ${sobject}.${field.name}, an encrypted text field`, ctx.loc);
            return boolean(false);
          } },
        // A describe holds no hidden deprecated field (case describe/203).
        isDeprecatedAndHidden: flag('isDeprecatedAndHidden', () => false),
      },
    });

    r.defineClass('PicklistEntry', {
      namespace: 'Schema',
      instance: {
        ...identityMethods((self) => `${entryOf(self).value}|${entryOf(self).label}|${entryOf(self).active}|${entryOf(self).default}`),
        getValue: { params: [], returns: 'String', impl: (_, self) => string(entryOf(self).value) },
        getLabel: { params: [], returns: 'String', impl: (_, self) => string(entryOf(self).label) },
        isActive: { params: [], returns: 'Boolean', impl: (_, self) => boolean(!!entryOf(self).active) },
        isDefaultValue: { params: [], returns: 'Boolean', impl: (_, self) => boolean(!!entryOf(self).default) },
      },
      // The properties `value`, `label`, `active` and `defaultValue` (case describe/017).
      memberLookup: (_ctx, self, name) => {
        const e = self.native as Entry;
        switch (name.toLowerCase()) {
          case 'value': return { type: 'String', value: string(e.value) };
          case 'label': return { type: 'String', value: string(e.label) };
          case 'active': return { type: 'Boolean', value: boolean(!!e.active) };
          case 'defaultvalue': return { type: 'Boolean', value: boolean(!!e.default) };
          default: return undefined;
        }
      },
    });

    // `describe.fields`: getMap() is read-only with lowercase, case-insensitive keys (case describe/012).
    r.defineClass('SObjectTypeFields', {
      namespace: 'Schema',
      instance: {
        getMap: { params: [], returns: `Map<String,${SOBJECT_FIELD}>`, impl: (ctx, self) => {
            const d = ((self as { t: 'Ref'; v: ApexObject }).v.native as FieldsState).describe;
            const entries: [Value, Value][] = shownFields(ctx, d).map((f) => [string(f.name.toLowerCase()), sobjectFieldValue(d.name, f.name)]);
            return foldedMap(ctx, { name: 'String', args: [] }, { name: SOBJECT_FIELD, args: [] }, entries);
          } },
      },
      // `SObjectType.Account.fields.Name` is the field's describe; the instance form does not compile in the org.
      memberLookup: (ctx, self, name) => {
        const state = self.native as FieldsState;
        const field = state.staticForm ? findField(state.describe, name) : undefined;
        if (field && !unseen(ctx, field) && state.staticForm === 'token') return { type: SOBJECT_FIELD, value: sobjectFieldValue(state.describe.name, field.name) };
        return field && !unseen(ctx, field) ? { type: FIELD_DESCRIBE, value: fieldDescribeValue(ctx, state.describe.name, field.name) } : undefined;
      },
    });
  },
});
