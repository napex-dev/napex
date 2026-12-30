// Invocable.Action.Result and Invocable.Action.Error as types: declared, built from JSON (the way a test builds one), their getters and text (cases core/049, dml/1217). The action that makes them is invocable-action.ts.

import { NotImplementedError, boolean, defineNativeClasses, nativeState as stateOf, string, stringOrNull, type ApexObject, type ApexType, type JsonValue, type NativeContext, type Value } from '@napex/apex-model';
import type { Node } from '@napex/apex-values';

export interface ActionError {
  code: string | null;
  message: string | null;
}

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

export const failedResult = (ctx: NativeContext, code: string, message: string): Value => resultValue(ctx, { success: false, errors: [{ code, message }], outputs: null });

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

export function deserializeInvocableResult(ctx: NativeContext, n: Node, type: ApexType): Value | undefined {
  const lower = type.name.toLowerCase();
  if (lower === RESULT.toLowerCase()) return resultFromJson(ctx, n, type);
  if (lower === ERROR.toLowerCase()) return ctx.newObject(typeNamed(ERROR), errorFromJson(ctx, n, type));
  return undefined;
}

function errorJson(_ctx: NativeContext, self: ApexObject): JsonValue {
  const e = self.native as ActionError;
  return { members: [['message', e.message === null ? null : string(e.message)], ['code', e.code === null ? null : string(e.code)]] };
}

function errorText(ctx: NativeContext, { code, message }: ActionError): string {
  if (code === null || message === null) throw new NotImplementedError(`the text of an ${ERROR} without a code or a message`, ctx.loc);
  return `Error:[code=${code}, message=${message}]`;
}

export const invocableResultsClasses = defineNativeClasses({
  name: 'apex-classes/invocable-results',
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
            return errors === null ? null : ctx.listOf(ERROR, errors.map((e) => errorValue(ctx, e)));
          },
        },
        getOutputParameters: { params: [], returns: 'Map<String,Object>', impl: (_, self) => stateOf<ResultState>(self).outputs },
      },
    });
    r.defineClass(ERROR, {
      namespace: 'System',
      json: errorJson,
      instance: {
        getCode: { params: [], returns: 'String', impl: (_, self) => stringOrNull(stateOf<ActionError>(self).code) },
        getMessage: { params: [], returns: 'String', impl: (_, self) => stringOrNull(stateOf<ActionError>(self).message) },
        toString: { params: [], returns: 'String', impl: (ctx: NativeContext, self: Value) => string(errorText(ctx, stateOf<ActionError>(self))) },
      },
    });
  },
});
