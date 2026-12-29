// Schema.FieldSet, FieldSetMember and the `fieldSets` of a DescribeSObjectResult, from the object's source (case describe/102).

import { NotImplementedError, boolean, defineNativeClasses, javaHash, integer, findField, findRelationship, meantByBareName, type ApexObject, type JsonValue, ref, relationshipType, sobjectFieldValue, sobjectTypeValue, string, type FieldDescribe, type NativeContext, type SObjectDescribe, type Value } from '@napex/apex-model';
import { foldedMap } from '@napex/apex-values';
import { isDbRequired } from '@napex/org/records';
import { readAsProperties } from './describe-properties.ts';
import { displayTypeOf } from './describe-fields.ts';
import { fieldLabel } from './describe-translations.ts';

export const FIELD_SETS = 'Schema.SObjectTypeFieldSets';
const FIELD_SET = 'Schema.FieldSet';
const FIELD_SET_MEMBER = 'Schema.FieldSetMember';

type SetOf = NonNullable<SObjectDescribe['fieldSets']>[number];
type FieldSetsState = { describe: SObjectDescribe; staticForm: boolean };
type FieldSetState = { describe: SObjectDescribe; set: SetOf };
type MemberState = { describe: SObjectDescribe; field: FieldDescribe; path: string; required: boolean };

const native = <T>(self: Value): T => (self as { t: 'Ref'; v: { native: T } }).v.native;

export function fieldSetsValue(d: SObjectDescribe, staticForm: boolean): Value {
  return ref({ type: { name: FIELD_SETS, args: [] }, fields: new Map(), native: { describe: d, staticForm } satisfies FieldSetsState });
}

const USER_DEFAULT: SetOf = {
  name: 'PersonalInfo_EPIM',
  label: 'PersonalInfo_EPIM',
  description: 'Fieldset for User Field Masking',
  fields: [
    'EmployeeNumber', 'FirstName', 'Title', 'Country', 'Extension', 'Email', 'SenderName', 'Street', 'PostalCode', 'Fax', 'City', 'Latitude', 'SenderEmail', 'Longitude', 'BadgeText',
    'Phone', 'State', 'Department', 'CompanyName', 'ManagerId', 'MobilePhone', 'Username', 'Alias', 'AboutMe', 'FederationIdentifier', 'LastName', 'Signature', 'Division', 'GeocodeAccuracy', 'Name',
  ].map((field) => ({ field, required: false })),
};

function setsOf(d: SObjectDescribe): readonly SetOf[] {
  if (d.fieldSets) return d.fieldSets;
  return d.name === 'User' ? [USER_DEFAULT] : [];
}

function setsByName(ctx: NativeContext, d: SObjectDescribe): [string, SetOf][] {
  if (d.describedOnly) throw new NotImplementedError(`the field sets of ${d.name}, an object the org does not list`, ctx.loc);
  const named = new Map<string, SetOf[]>();
  for (const set of setsOf(d)) named.set(set.name.toLowerCase(), [...(named.get(set.name.toLowerCase()) ?? []), set]);
  return [...named.values()].flatMap((of) => {
    const meant = meantByBareName(of, (s) => s.namespace ?? null, ctx.callerNamespace());
    if (!meant) throw new NotImplementedError(`a field set name two packages have: ${d.name}.${of[0]!.name}`, ctx.loc);
    return of.flatMap((set): [string, SetOf][] => (set === meant ? [[set.name, set]] : set.namespace ? [[`${set.namespace}__${set.name}`, set]] : []));
  });
}

function setNamed(ctx: NativeContext, d: SObjectDescribe, name: string): SetOf | undefined {
  const wanted = name.toLowerCase();
  return (
    setsByName(ctx, d).find(([known]) => known.toLowerCase() === wanted)?.[1] ??
    setsOf(d).find((s) => s.namespace && `${s.namespace}__${s.name}`.toLowerCase() === wanted)
  );
}

const memberKey = (m: MemberState): string => `${m.describe.name}.${m.path}.${m.required}`.toLowerCase();

function memberLabel(ctx: NativeContext, { describe, field }: MemberState): string {
  const label = fieldLabel(ctx, describe, field.name, field.label);
  if (label === undefined) throw new NotImplementedError(`the label of ${describe.name}.${field.name}, which the schema lacks`, ctx.loc, 'project-data');
  return label;
}

function memberJson(ctx: NativeContext, self: ApexObject): JsonValue {
  const m = self.native as MemberState;
  const display = displayTypeOf(ctx, m.describe.name, m.field);
  const apex = display?.t === 'Ref' ? ctx.enumName(display.v) : undefined;
  if (!apex) throw new NotImplementedError(`JSON.serialize of a field set member of the type ${m.field.type}`, ctx.loc);
  return { members: [['dbRequired', boolean(isDbRequired(m.field))], ['fieldPath', string(m.path)], ['label', string(memberLabel(ctx, m))], ['required', boolean(m.required)], ['type', string(apex.toLowerCase())], ['typeApex', string(apex)]] };
}

function setValue(d: SObjectDescribe, set: SetOf): Value {
  return ref({ type: { name: FIELD_SET, args: [] }, fields: new Map(), native: { describe: d, set } satisfies FieldSetState });
}

export const describeFieldSetsClasses = defineNativeClasses({
  name: 'apex-classes/describe-fieldsets',
  register(r) {
    r.defineClass('SObjectTypeFieldSets', {
      namespace: 'Schema',
      instance: {
        toString: { params: [], returns: 'String', impl: (_: NativeContext, self: Value) => string(`FieldSets[${native<FieldSetsState>(self).describe.name}]`) },
        getMap: { params: [], returns: `Map<String,${FIELD_SET}>`, impl: (ctx, self) => {
            const { describe } = native<FieldSetsState>(self);
            const entries: [Value, Value][] = setsByName(ctx, describe).map(([name, s]) => [string(name.toLowerCase()), setValue(describe, s)]);
            return foldedMap(ctx, { name: 'String', args: [] }, { name: FIELD_SET, args: [] }, entries);
          } },
      },
      memberLookup: (ctx, self, name) => {
        const state = self.native as FieldSetsState;
        if (!state.staticForm) return undefined;
        const set = setNamed(ctx, state.describe, name);
        return set ? { type: FIELD_SET, value: setValue(state.describe, set) } : undefined;
      },
    });

    r.defineClass('FieldSet', {
      namespace: 'Schema',
      ...readAsProperties({
        getName: { params: [], returns: 'String', impl: (_, self) => string(native<FieldSetState>(self).set.name) },
        getLabel: { params: [], returns: 'String', impl: (_, self) => string(native<FieldSetState>(self).set.label) },
        getDescription: { params: [], returns: 'String', impl: (_, self) => {
            const d = native<FieldSetState>(self).set.description;
            return d === undefined ? null : string(d);
          } },
        getNameSpace: { params: [], returns: 'String', impl: (ctx, self) => {
            const { describe, set } = native<FieldSetState>(self);
            if (set.namespace || /^[A-Za-z0-9]+__.+__[a-z]+$/i.test(describe.name)) throw new NotImplementedError(`the namespace of a field set of ${describe.name} that a package has`, ctx.loc);
            return null;
          } },
        getSObjectType: { params: [], returns: 'Schema.SObjectType', impl: (_, self) => sobjectTypeValue(native<FieldSetState>(self).describe.name) },
        getFields: { params: [], returns: `List<${FIELD_SET_MEMBER}>`, impl: (ctx, self) => {
            const { describe, set } = native<FieldSetState>(self);
            const list = ctx.construct({ name: 'List', args: [{ name: FIELD_SET_MEMBER, args: [] }] }, []);
            for (const m of set.fields) {
              const steps = m.field.split('.');
              let at = describe;
              for (const step of steps.slice(0, -1)) {
                const lookup = findRelationship(at, step);
                const next = lookup && ctx.sobject(relationshipType(lookup));
                if (!next) throw new NotImplementedError(`the relationship ${step} of ${at.name} in a field set, which the schema lacks`, ctx.loc, 'project-data');
                at = next;
              }
              const field = findField(at, steps.at(-1)!);
              if (!field) throw new NotImplementedError(`the field ${at.name}.${steps.at(-1)} of a field set, which the schema lacks`, ctx.loc, 'project-data');
              ctx.call(list, 'add', [ref({ type: { name: FIELD_SET_MEMBER, args: [] }, fields: new Map(), native: { describe: at, field, path: m.field, required: m.required } satisfies MemberState })]);
            }
            return list;
          } },
      }),
    });

    r.defineClass('FieldSetMember', {
      json: memberJson,
      namespace: 'Schema',
      ...readAsProperties({
        equals: { params: ['Object'], returns: 'Boolean', impl: (_, self, [other]) => boolean(other?.t === 'Ref' && other.v.type.name === FIELD_SET_MEMBER && memberKey(native<MemberState>(self)) === memberKey(other.v.native as MemberState)) },
        hashCode: { params: [], returns: 'Integer', impl: (_, self) => integer(javaHash(memberKey(native<MemberState>(self)))) },
        getFieldPath: { params: [], returns: 'String', impl: (_, self) => string(native<MemberState>(self).path) },
        getLabel: { params: [], returns: 'String', impl: (ctx, self) => {
            return string(memberLabel(ctx, native<MemberState>(self)));
          } },
        getRequired: { params: [], returns: 'Boolean', impl: (_, self) => boolean(native<MemberState>(self).required) },
        getDBRequired: { params: [], returns: 'Boolean', impl: (_, self) => boolean(isDbRequired(native<MemberState>(self).field)) },
        getType: { params: [], returns: 'Schema.DisplayType', impl: (ctx, self) => displayTypeOf(ctx, native<MemberState>(self).describe.name, native<MemberState>(self).field) },
        getSObjectField: { params: [], returns: 'Schema.SObjectField', impl: (_, self) => sobjectFieldValue(native<MemberState>(self).describe.name, native<MemberState>(self).field.name) },
      }),
    });
  },
});
