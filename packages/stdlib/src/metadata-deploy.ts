// Metadata API in Apex: Metadata.DeployContainer, CustomMetadata, DeployCallback, DeployResult and the rest of a deployment's data, and Metadata.Operations.enqueueDeployment (cases tests/Tst_MetadataDeploy).
// A deployment from a test is refused; one outside a test is a Gap.

import { ApexException, NotImplementedError, definePlugin, type ApexObject, type NativeContext, type Value } from '@napex/plugin-api';

const listOf = (ctx: NativeContext, type: string): Value => ctx.construct({ name: 'List', args: [{ name: type, args: [] }] }, []);

const itemsOf = (self: Value): Value[] => (self as { v: ApexObject }).v.native as Value[];

/** The data classes, with their fields in the order JSON.serialize writes them (case tests/Tst_MetadataDeploy deployResultSerialized). */
const DATA: Record<string, Record<string, string>> = {
  DeployMessage: {
    success: 'Boolean', problemType: 'Object', problem: 'String', lineNumber: 'Integer', id: 'Id', fullName: 'String', fileName: 'String',
    deleted: 'Boolean', createdDate: 'Datetime', created: 'Boolean', componentType: 'String', columnNumber: 'Integer', changed: 'Boolean',
  },
  DeployDetails: { componentSuccesses: 'List<Metadata.DeployMessage>', componentFailures: 'List<Metadata.DeployMessage>' },
  DeployResult: {
    success: 'Boolean', status: 'Metadata.DeployStatus', stateDetail: 'String', startDate: 'Datetime', rollbackOnError: 'Boolean',
    numberComponentsTotal: 'Integer', numberComponentsDeployed: 'Integer', numberComponentErrors: 'Integer', messages: 'List<Metadata.DeployMessage>',
    lastModifiedDate: 'Datetime', ignoreWarnings: 'Boolean', id: 'Id', errorStatusCode: 'Object', errorMessage: 'String', done: 'Boolean',
    details: 'Metadata.DeployDetails', createdDate: 'Datetime', createdByName: 'String', createdBy: 'Id', completedDate: 'Datetime', checkOnly: 'Boolean',
    canceledByName: 'String', canceledBy: 'Id',
  },
};

/** Metadata.CustomMetadata's fields; `protected` is a reserved word, so Apex writes `protected_x` (case tests/Tst_MetadataDeployData). */
const CUSTOM_METADATA: Record<string, string> = {
  fullName: 'String', label: 'String', description: 'String', protected_x: 'Boolean', values: 'List<Metadata.CustomMetadataValue>',
};

/** A constructor that sets every declared field: null, or an empty list for a List field (so each is there to serialize). */
const blank = (fields: Record<string, string>) => ({
  params: [] as string[],
  impl: (ctx: NativeContext, self: ApexObject) => {
    for (const [field, type] of Object.entries(fields)) {
      const element = /^List<(.+)>$/.exec(type)?.[1];
      self.fields.set(field, element ? listOf(ctx, element) : null);
    }
  },
});

/** The members JSON.serialize writes for a deployment's data object, in order; undefined for any other object. */
export function deployMembers(obj: ApexObject): [string, Value][] | undefined {
  const name = obj.type.name.replace(/^metadata\./i, '');
  return Object.keys(DATA).includes(name) ? [...obj.fields] : undefined;
}

export const metadataDeployPlugin = definePlugin({
  name: 'stdlib/metadata-deploy',
  register(r) {
    r.defineClass('DeployStatus', { namespace: 'Metadata', enumValues: ['Pending', 'InProgress', 'Succeeded', 'SucceededPartial', 'Failed', 'Canceling', 'Canceled'] });
    r.defineClass('DeployCallback', { namespace: 'Metadata' });

    r.defineClass('Metadata', { namespace: 'Metadata', extensible: true, fields: { fullName: 'String' }, constructors: [{ params: [], impl: () => undefined }] });
    r.defineClass('CustomMetadataValue', {
      namespace: 'Metadata',
      fields: { field: 'String', value: 'Object' },
      constructors: [{ params: [], impl: () => undefined }],
    });
    r.defineClass('CustomMetadata', {
      namespace: 'Metadata',
      superclass: 'Metadata.Metadata',
      fields: CUSTOM_METADATA,
      constructors: [blank(CUSTOM_METADATA)],
    });

    r.defineClass('DeployContainer', {
      namespace: 'Metadata',
      constructors: [{ params: [], impl: (_, self) => void (self.native = [] as Value[]) }],
      instance: {
        addMetadata: { params: ['Metadata.Metadata'], returns: 'void', impl: (_, self, [m]) => void itemsOf(self).push(m ?? null) },
        getMetadata: {
          params: [],
          returns: 'List<Metadata.Metadata>',
          impl: (ctx, self) => {
            const list = listOf(ctx, 'Metadata.Metadata');
            for (const m of itemsOf(self)) ctx.call(list, 'add', [m]);
            return list;
          },
        },
      },
    });

    for (const [name, fields] of Object.entries(DATA)) r.defineClass(name, { namespace: 'Metadata', fields, constructors: [blank(fields)] });
    r.defineClass('DeployCallbackContext', {
      namespace: 'Metadata',
      // A project's test subclasses it to give a job Id of its own.
      extensible: true,
      constructors: [{ params: [], impl: () => undefined }],
      instance: { getCallbackJobId: { params: [], returns: 'Id', impl: () => null } },
    });

    r.defineClass('Operations', {
      namespace: 'Metadata',
      statics: {
        enqueueDeployment: {
          params: ['Metadata.DeployContainer', 'Metadata.DeployCallback'],
          returns: 'Id',
          impl: (ctx) => {
            if (ctx.runningTest()) throw new ApexException('System.AsyncException', 'Metadata cannot be deployed from within a test');
            throw new NotImplementedError('Metadata.Operations.enqueueDeployment outside a test', ctx.loc);
          },
        },
      },
    });
  },
});
