// Invocable.Action.Result and Invocable.Action.Error as types: declared, built from JSON (the way a test builds one), their getters (case core/049). The action that makes them is invocable-action.ts.

import { NotImplementedError, boolean, definePlugin, nativeState as stateOf, stringOrNull, type ApexObject, type ApexType, type NativeContext, type Value } from '@napex/plugin-api';
import { listOf } from './database-results.ts';
import type { Node } from './json.ts';

/** One error of a result: the status code and the text. */
export interface ActionError {
  code: string | null;
  message: string | null;
}

/** What a Result keeps in `native`. `errors` and `outputs` are null for a result read from JSON that had none; `outputs` is an Apex `Map<String, Object>`. */
export interface ResultState {
  success: boolean;
  errors: ActionError[] | null;
  outputs: Value;
}

const RESULT = 'Invocable.Action.Result';
const ERROR = 'Invocable.Action.Error';
const typeNamed = (name: string): ApexType => ({ name, args: [] });

export const resultValue = (ctx: NativeContext, state: ResultState): Value => ctx.newObject(typeNamed(RESULT), state);
const errorValue = (ctx: NativeContext, e: ActionError): Value => ctx.newObject(typeNamed(ERROR), e);

/** A failed result: the one error, and no outputs. */
export const failedResult = (ctx: NativeContext, code: string, message: string): Value => resultValue(ctx, { success: false, errors: [{ code, message }], outputs: null });

/** The text of a JSON string or null; any other node is not a text an Error holds. */
function textOf(ctx: NativeContext, n: Node | undefined, key: string): string | null {
  if (n === undefined || n.k === 'null') return null;
  if (n.k === 'str') return n.v;
  throw new NotImplementedError(`JSON.deserialize of a ${n.k} into ${ERROR} ${key}`, ctx.loc);
}

const entriesOf = (ctx: NativeContext, n: Node, type: ApexType): Map<string, Node> => {
  if (n.k !== 'obj') throw new NotImplementedError(`JSON.deserialize of a ${n.k} into ${type.name}`, ctx.loc);
  return new Map(n.entries.map(([k, v]) => [k.toLowerCase(), v]));
};

function errorFromJson(ctx: NativeContext, n: Node, type: ApexType): ActionError {
  const entries = entriesOf(ctx, n, type);
  return { code: textOf(ctx, entries.get('code'), 'code'), message: textOf(ctx, entries.get('message'), 'message') };
}

/** The outputs a JSON `outputParameters` gives: absent or null is none, an empty object an empty map; entries are unrecorded. */
function outputsFromJson(ctx: NativeContext, n: Node | undefined): Value {
  if (n === undefined || n.k === 'null') return null;
  if (n.k !== 'obj' || n.entries.length) throw new NotImplementedError(`JSON.deserialize of outputParameters with entries into ${RESULT}`, ctx.loc);
  return ctx.construct({ name: 'Map', args: [typeNamed('String'), typeNamed('Object')] }, []);
}

function resultFromJson(ctx: NativeContext, n: Node, type: ApexType): Value {
  const entries = entriesOf(ctx, n, type);
  const success = entries.get('success');
  const errors = entries.get('errors');
  if (success?.k !== 'bool') throw new NotImplementedError(`JSON.deserialize into ${RESULT} without a success`, ctx.loc);
  if (entries.get('action')?.k === 'obj') throw new NotImplementedError(`JSON.deserialize into ${RESULT} of an action`, ctx.loc);
  return resultValue(ctx, {
    success: success.v,
    errors: errors?.k === 'arr' ? errors.items.map((e) => errorFromJson(ctx, e, type)) : null,
    outputs: outputsFromJson(ctx, entries.get('outputparameters')),
  });
}

/** The value an Invocable.Action result type reads from a JSON node; undefined when the type is neither. */
export function deserializeInvocableResult(ctx: NativeContext, n: Node, type: ApexType): Value | undefined {
  const lower = type.name.toLowerCase();
  if (lower === RESULT.toLowerCase()) return resultFromJson(ctx, n, type);
  if (lower === ERROR.toLowerCase()) return ctx.newObject(typeNamed(ERROR), errorFromJson(ctx, n, type));
  return undefined;
}

/** The JSON of an Error (case core/049): `message` then `code`, as a class's fields are written. A Result is unrecorded. */
export function invocableNode(ctx: NativeContext, o: ApexObject): Node {
  if (o.type.name !== ERROR) throw new NotImplementedError(`JSON.serialize of a ${o.type.name}`, ctx.loc);
  const e = o.native as ActionError;
  const text = (s: string | null): Node => (s === null ? { k: 'null' } : { k: 'str', v: s, pos: 0 });
  return { k: 'obj', entries: [['message', text(e.message)], ['code', text(e.code)]], pos: 0 };
}

export const invocableResultsPlugin = definePlugin({
  name: 'stdlib/invocable-results',
  register(r) {
    r.defineClass(RESULT, {
      namespace: 'System',
      instance: {
        isSuccess: { params: [], returns: 'Boolean', impl: (_, self) => boolean(stateOf<ResultState>(self).success) },
        getErrors: {
          params: [],
          returns: `List<${ERROR}>`,
          impl: (ctx, self) => {
            const errors = stateOf<ResultState>(self).errors;
            return errors === null ? null : listOf(ctx, ERROR, errors.map((e) => errorValue(ctx, e)));
          },
        },
        getOutputParameters: { params: [], returns: 'Map<String,Object>', impl: (_, self) => stateOf<ResultState>(self).outputs },
      },
    });
    r.defineClass(ERROR, {
      namespace: 'System',
      instance: {
        getCode: { params: [], returns: 'String', impl: (_, self) => stringOrNull(stateOf<ActionError>(self).code) },
        getMessage: { params: [], returns: 'String', impl: (_, self) => stringOrNull(stateOf<ActionError>(self).message) },
      },
    });
  },
});
