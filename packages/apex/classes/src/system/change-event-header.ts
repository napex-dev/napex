// EventBus.ChangeEventHeader: the header of a change event, built bare in a test (cases events/011-013, tests/Tst_ChangeEventHeader): its members, getters, text and JSON. A list is copied when assigned and the JSON keeps it as assigned. Equality of two headers is unrecorded (the org fails with an internal error).

import { NotImplementedError, boolean, defineNativeClasses, idSuffix, integer, long, string, type ApexObject, type JsonValue, type NativeContext, type Value } from '@napex/apex-model';

const TYPE = 'EventBus.ChangeEventHeader';

const MEMBERS: Record<string, string> = {
  entityName: 'String',
  recordIds: 'List<String>',
  changeType: 'String',
  changeOrigin: 'String',
  transactionKey: 'String',
  sequenceNumber: 'Integer',
  commitTimestamp: 'Long',
  commitUser: 'String',
  commitNumber: 'Long',
  nulledFields: 'List<String>',
  diffFields: 'List<String>',
  changedFields: 'List<String>',
};

const getterName = (member: string): string => `get${member[0]!.toUpperCase()}${member.slice(1)}`;
const sorted = (): string[] => Object.keys(MEMBERS).sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
const memberOf = (o: ApexObject, member: string): Value => o.fields.get(member) ?? null;

type Assigned = Map<string, Value>;

const assignedOf = (o: ApexObject): Assigned => (o.native ??= new Map()) as Assigned;
const isList = (member: string): boolean => MEMBERS[member]!.startsWith('List<');
const longId = (v: Value): Value => (v?.t === 'String' && v.v.length === 15 ? string(v.v + idSuffix(v.v)) : v);

function listCopy(ctx: NativeContext, member: string, list: Value, each: (v: Value) => Value = (v) => v): Value {
  return ctx.listOf(MEMBERS[member]!.slice(5, -1), (ctx.items(list) ?? []).map(each));
}

function written(ctx: NativeContext, self: ApexObject, member: string, value: Value): Value {
  if (!isList(member)) return value;
  if (member === 'recordIds' && value === null) throw new NotImplementedError(`assigning null to ${TYPE}.recordIds`, ctx.loc);
  const each = member === 'recordIds' ? longId : undefined;
  assignedOf(self).set(member, listCopy(ctx, member, value, each));
  return listCopy(ctx, member, value, each);
}

function initialize(ctx: NativeContext, self: ApexObject): void {
  for (const [member, type] of Object.entries(MEMBERS)) {
    self.fields.set(member, type === 'Integer' ? integer(0) : type === 'Long' ? long(0n) : null);
    if (isList(member)) self.fields.set(member, written(ctx, self, member, listCopy(ctx, member, null)));
  }
}

function headerJson(_ctx: NativeContext, self: ApexObject): JsonValue {
  return { members: Object.keys(MEMBERS).sort().map((m): [string, Value] => [m, isList(m) ? (assignedOf(self).get(m) ?? null) : memberOf(self, m)]) };
}

export const changeEventHeaderClasses = defineNativeClasses({
  name: 'apex-classes/change-event-header',
  register(r) {
    const getters = Object.fromEntries(
      Object.entries(MEMBERS).map(([member, type]) => [getterName(member), { params: [], returns: type, impl: (_: NativeContext, self: Value) => memberOf((self as { v: ApexObject }).v, member) }]),
    );
    r.defineClass(TYPE, {
      namespace: 'System',
      json: headerJson,
      fields: MEMBERS,
      written,
      copy: (_, self, copy) => new Map([...assignedOf(self)].map(([member, v]): [string, Value] => [member, copy(v)])),
      constructors: [{ params: [], impl: (ctx, self) => initialize(ctx, self) }],
      instance: {
        ...getters,
        toString: {
          params: [],
          returns: 'String',
          impl: (ctx: NativeContext, self: Value) => {
            const o = (self as { v: ApexObject }).v;
            return string(`eventbus.ChangeEventHeader[${sorted().map((m) => `${getterName(m)}=${ctx.toString(memberOf(o, m))};`).join('')}]`);
          },
        },
        equals: {
          params: ['Object'],
          returns: 'Boolean',
          impl: (ctx: NativeContext, self: Value, [other]: Value[]) => {
            const same = other?.t === 'Ref' && other.v === (self as { v: ApexObject }).v;
            if (!same) throw new NotImplementedError('equality of two EventBus.ChangeEventHeader', ctx.loc);
            return boolean(true);
          },
        },
      },
    });
  },
});
