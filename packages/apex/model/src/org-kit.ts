// The synthetic org for tests: a made-up schema, or the context a native method is handed, answering only what the test states (docs/explanation/design/project.md).

import { unreadSettings, type NativeContext, type OrgSchema, type SObjectDescribe } from '@napex/apex-model';
import type { HostContext, ProgramPort } from './host.ts';

export type Stated<T> = Partial<T> & { objects?: readonly SObjectDescribe[] };

function lookup(objects: readonly SObjectDescribe[]) {
  const byName = new Map(objects.map((d) => [d.name.toLowerCase(), d]));
  return {
    sobject: (name: string) => byName.get(name.toLowerCase()),
    sobjectNames: () => [...byName.values()].map((d) => d.name),
    sobjectByKeyPrefix: (prefix: string) => [...byName.values()].find((d) => d.keyPrefix === prefix),
  };
}

export function syntheticSchema({ objects = [], ...stated }: Stated<OrgSchema> = {}): OrgSchema {
  return {
    mayBeType: () => true,
    ...lookup(objects),
    customMetadata: () => [],
    orgDomain: () => undefined,
    orgSettings: unreadSettings,
    cachePartitions: () => [],
    standardLabels: () => undefined,
    ...stated,
  };
}

function unstated(): never {
  throw new Error('the test asked the context for something it did not state');
}

export function nativeContext({ objects = [], program = {}, ...stated }: Partial<NativeContext> & { objects?: readonly SObjectDescribe[]; program?: Partial<ProgramPort> } = {}): HostContext {
  const states = new Map<object, unknown>();
  const classStates = new Map<object, unknown>();
  return {
    loc: { file: 'test', line: 1, col: 1 },
    runState: <T>(key: object, init: () => T): T => (states.has(key) || states.set(key, init()), states.get(key) as T),
    classState: <T>(key: object, init: () => T): T => (classStates.has(key) || classStates.set(key, init()), classStates.get(key) as T),
    ...lookup(objects),
    orgSettings: unreadSettings,
    runningLive: () => false,
    isolatedTest: () => false,
    equals: unstated, equalsMethod: unstated, systemEquals: unstated, hashCode: unstated, systemHashCode: unstated, toString: unstated, instanceOf: unstated, call: unstated,
    newObject: unstated, construct: unstated, newInstance: unstated, blankObject: unstated, userClass: unstated, createStub: unstated,
    items: unstated, entries: unstated, listOf: unstated, mapOf: unstated, jsonOf: unstated, qualifiedTypeName: unstated,
    userFields: unstated, userMethods: unstated, enumValue: unstated, userEnumValue: unstated, enumType: unstated, enumName: unstated,
    findType: unstated, namespaceRequired: unstated, isAssignable: unstated,
    callStack: unstated, callerNamespace: unstated, callerApiVersion: unstated, everyCallerBefore: unstated, classSharing: unstated, debug: unstated, warn: unstated,
    orgDomain: unstated, hasPage: unstated, user: unstated, runningTest: unstated,
    query: unstated, parseQuery: unstated, sosl: unstated,
    heapSize: () => undefined, allocate: () => {},
    program: {
      census: undefined,
      tracing: false,
      freshStatics: () => {},
      checkStop: () => {},
      leavesOut: () => false,
      idCounters: () => undefined,
      orgData: () => [],
      customLabel: unstated, labelTranslated: unstated, projectNamespace: unstated, customMetadata: unstated, cachePartitions: unstated, standardLabels: unstated, orgHolds: unstated, triggersOn: unstated,
      copy: unstated, adopt: unstated, stackTraceOf: unstated, onOwnStack: unstated,
      classIsGlobal: unstated, construction: unstated, featureParameters: unstated, hidesFields: unstated, flowRunner: unstated, invocable: unstated, renderEmailTemplate: unstated,
      ...program,
    },
    ...stated,
  };
}
