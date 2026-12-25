// Invocable.Action: a custom action of the type apex (an @InvocableMethod) or flow (an autolaunched flow), its invocations and the results of invoke() (cases core/048, core/049). The Result and Error types are invocable-results.ts.

import { programOf } from '@napex/apex-model/host';
import { entriesOf } from '../apex-host/index.ts';
import { randomBytes } from 'node:crypto';
import { ApexException, NotImplementedError, defineNativeClasses, ref, string, type ApexObject, type ApexType, type InvocableAction, type NativeContext, type Value } from '@napex/apex-model';
import { runnerOf } from './flow-interview.ts';
import { failedResult, resultValue } from './invocable-results.ts';

const TYPE = 'Invocable.Action';
const RESULT = 'Invocable.Action.Result';
const STRING: ApexType = { name: 'String', args: [] };
const OBJECT: ApexType = { name: 'Object', args: [] };
const MAP_OF_OBJECTS: ApexType = { name: 'Map', args: [STRING, OBJECT] };

interface ActionState {
  kind: 'apex' | 'flow';
  name: string;
  invocations: Value[];
}

const stateOf = (self: Value): ActionState => (self as { v: ApexObject }).v.native as ActionState;
const newMap = (ctx: NativeContext): Value => ctx.construct(MAP_OF_OBJECTS, []);

function mapOf(ctx: NativeContext, entries: Iterable<[string, Value]>): Value {
  const map = newMap(ctx);
  for (const [k, v] of entries) ctx.call(map, 'put', [string(k), v]);
  return map;
}

const missingAction = (ctx: NativeContext, name: string): Value => failedResult(ctx, 'MISSING_RECORD', `Action name not found: ${name}`);

function misfit(inputs: InvocableAction['inputs'], className: string, request: ReadonlyMap<string, Value>): { code: string; message: string } | undefined {
  const declared = new Set(inputs.map((p) => p.name.toLowerCase()));
  const unknown = [...request.keys()].find((k) => !declared.has(k.toLowerCase()));
  if (unknown !== undefined) return { code: 'INVALID_INPUT', message: `An invocable variable wasn't found for Apex action ${className}: ${unknown}` };
  const missing = inputs.find((p) => p.required && (request.get(p.name) ?? null) === null);
  return missing && { code: 'REQUIRED_FIELD_MISSING', message: `Missing required input parameter: ${missing.name}` };
}

function requestOf(ctx: NativeContext, inputs: InvocableAction['inputs'], invocation: Value): Map<string, Value> {
  const byLower = new Map(inputs.map((p) => [p.name.toLowerCase(), p.name]));
  return new Map(entriesOf(ctx, invocation).map(([key, v]) => {
    const k = ctx.toString(key);
    return [byLower.get(k.toLowerCase()) ?? k, v];
  }));
}

function onlyOne(ctx: NativeContext, invocations: readonly Value[], what: string): void {
  if (invocations.length > 1) throw new NotImplementedError(`Invocable.Action of the type apex with several invocations when ${what}`, ctx.loc);
}

function invokeApex(ctx: NativeContext, name: string, invocations: readonly Value[]): Value[] {
  const action = programOf(ctx).invocable(name);
  if (!action) return invocations.map(() => missingAction(ctx, name));
  const requests = invocations.map((i) => requestOf(ctx, action.inputs, i));
  const misfits = requests.flatMap((r) => misfit(action.inputs, name, r) ?? []);
  if (misfits.length) {
    onlyOne(ctx, invocations, 'an input does not fit');
    return [failedResult(ctx, misfits[0]!.code, misfits[0]!.message)];
  }
  try {
    const outputs = action.call(requests);
    if (!action.outputs.length) throw new NotImplementedError('Invocable.Action of the type apex over a method that returns nothing', ctx.loc);
    return outputs.map((out) => resultValue(ctx, { success: true, errors: [], outputs: mapOf(ctx, out) }));
  } catch (e) {
    if (!(e instanceof ApexException) || e.uncatchable) throw e;
    onlyOne(ctx, invocations, 'the method throws');
    return [failedResult(ctx, 'APEX_FAILED', `An Apex error occurred: ${e.type}: ${e.message}`)];
  }
}

const interviewOutputs = (status: 'Finished' | 'Error'): [string, Value][] => [
  ['Flow__InterviewGuid', string(`${randomBytes(20).toString('hex')}-${randomBytes(2).toString('hex')}`)],
  ['Flow__InterviewStatus', string(status)],
];

function invokeFlow(ctx: NativeContext, name: string, invocations: readonly Value[]): Value[] {
  const runner = runnerOf(ctx);
  return invocations.map((inputs) => {
    const run = runner.invokeFlow(ctx, name, inputs);
    if (!run) return missingAction(ctx, name);
    if (run.fault) {
      return resultValue(ctx, { success: false, errors: [run.fault], outputs: mapOf(ctx, interviewOutputs('Error')) });
    }
    return resultValue(ctx, { success: true, errors: [], outputs: mapOf(ctx, [...run.outputs, ...interviewOutputs('Finished')]) });
  });
}

const actionOf = (ctx: NativeContext, kind: ActionState['kind'], name: string): Value => ref({ type: { name: TYPE, args: [] }, fields: new Map(), native: { kind, name, invocations: [newMap(ctx)] } satisfies ActionState });

function createCustomAction(ctx: NativeContext, type: string | null, name: string | null): Value {
  if (type === null || name === null) throw new NotImplementedError('Invocable.Action.createCustomAction with a null', ctx.loc);
  const kind = type.toLowerCase();
  if (kind !== 'apex' && kind !== 'flow') throw new ApexException('System.TypeException', `"${type}" isn't a valid action type.`);
  return actionOf(ctx, kind, name);
}

function invoke(ctx: NativeContext, self: Value): Value {
  const { kind, name, invocations } = stateOf(self);
  const results = kind === 'apex' ? invokeApex(ctx, name, invocations) : invokeFlow(ctx, name, invocations);
  return ctx.listOf(RESULT, results);
}

function setInvocations(ctx: NativeContext, self: Value, maps: Value): Value {
  const items = maps === null ? [] : [...ctx.items(maps)!];
  if (!items.length || items.includes(null)) throw new NotImplementedError('Invocable.Action.setInvocations with no invocations or a null one', ctx.loc);
  stateOf(self).invocations = items;
  return self;
}

export const invocableActionClasses = defineNativeClasses({
  name: 'apex-classes/invocable-action',
  register(r) {
    r.defineClass(TYPE, {
      namespace: 'System',
      statics: {
        createCustomAction: {
          params: ['String', 'String'],
          returns: TYPE,
          impl: (ctx, [type = null, name = null]) => createCustomAction(ctx, type === null ? null : ctx.toString(type), name === null ? null : ctx.toString(name)),
        },
        createStandardAction: {
          params: ['String'],
          returns: TYPE,
          impl: (ctx) => {
            throw new NotImplementedError('Invocable.Action.createStandardAction', ctx.loc);
          },
        },
      },
      instance: {
        setInvocationParameter: {
          params: ['String', 'Object'],
          returns: TYPE,
          impl: (ctx, self, [name = null, value = null]) => {
            const last = stateOf(self).invocations.at(-1)!;
            ctx.call(last, 'put', [name, value]);
            return self;
          },
        },
        addInvocation: {
          params: [],
          returns: TYPE,
          impl: (ctx, self) => {
            stateOf(self).invocations.push(newMap(ctx));
            return self;
          },
        },
        clearInvocations: {
          params: [],
          returns: TYPE,
          impl: (ctx, self) => {
            stateOf(self).invocations = [newMap(ctx)];
            return self;
          },
        },
        setInvocations: { params: ['List<Map<String,Object>>'], returns: TYPE, impl: (ctx, self, [maps = null]) => setInvocations(ctx, self, maps) },
        invoke: { params: [], returns: `List<${RESULT}>`, impl: (ctx, self) => invoke(ctx, self) },
      },
    });
  },
});
