// EventBus.ChangeEventHeader: the header of a change event, built bare in a test (cases events/011, 012, tests/Tst_ChangeEventHeader): its members, getters, text and JSON. Equality of two headers is unrecorded (the org fails with an internal error).

import { NotImplementedError, boolean, definePlugin, integer, long, string, type ApexObject, type NativeContext, type Value } from '@napex/plugin-api';
import type { Node } from './json.ts';

const TYPE = 'EventBus.ChangeEventHeader';

/** The public members and their Apex types. The org reads a text assigned to `recordIds` back as an 18-character Id (case events/011 once did); that conversion is not modelled, so the case writes `changedFields`. */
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

/** A bare header: no text, zero numbers and empty lists (case events/011). */
function initialize(ctx: NativeContext, self: ApexObject): void {
  for (const [member, type] of Object.entries(MEMBERS)) {
    const empty = type.startsWith('List<') ? ctx.construct({ name: 'List', args: [{ name: type.slice(5, -1), args: [] }] }, []) : null;
    self.fields.set(member, type === 'Integer' ? integer(0) : type === 'Long' ? long(0n) : empty);
  }
}

/** The JSON of a header (case events/011): every member, by name in code-point order; undefined for another value. */
export function changeEventHeaderNode(ctx: NativeContext, v: Value, toNode: (x: Value) => Node): Node | undefined {
  if (v?.t !== 'Ref' || v.v.type.name !== TYPE) return undefined;
  const o = v.v;
  return { k: 'obj', entries: Object.keys(MEMBERS).sort().map((m): [string, Node] => [m, toNode(memberOf(o, m))]), pos: 0 };
}

export const changeEventHeaderPlugin = definePlugin({
  name: 'stdlib/change-event-header',
  register(r) {
    const getters = Object.fromEntries(
      Object.entries(MEMBERS).map(([member, type]) => [getterName(member), { params: [], returns: type, impl: (_: NativeContext, self: Value) => memberOf((self as { v: ApexObject }).v, member) }]),
    );
    r.defineClass(TYPE, {
      namespace: 'System',
      fields: MEMBERS,
      constructors: [{ params: [], impl: (ctx, self) => initialize(ctx, self) }],
      instance: {
        ...getters,
        // `eventbus.ChangeEventHeader[getChangedFields=();...]`: each getter by name (case events/011).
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
