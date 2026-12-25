// Metadata API in Apex: deploy containers, custom metadata, callbacks, results and Metadata.Operations.enqueueDeployment (cases tests/Tst_MetadataDeploy).
import { ApexException, NotImplementedError, defineNativeClasses, type ApexObject, type JsonValue, type NativeContext, type Value } from '@napex/apex-model';


const itemsOf = (self: Value): Value[] => (self as { v: ApexObject }).v.native as Value[];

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

const CUSTOM_METADATA: Record<string, string> = {
  fullName: 'String', label: 'String', description: 'String', protected_x: 'Boolean', values: 'List<Metadata.CustomMetadataValue>',
};

const blank = (fields: Record<string, string>) => ({
  params: [] as string[],
  impl: (ctx: NativeContext, self: ApexObject) => {
    for (const [field, type] of Object.entries(fields)) {
      const element = /^List<(.+)>$/.exec(type)?.[1];
      self.fields.set(field, element ? ctx.listOf(element, []) : null);
    }
  },
});

function deployJson(_ctx: NativeContext, self: ApexObject, suppressNulls: boolean): JsonValue {
  return { members: [...self.fields].filter(([, value]) => !suppressNulls || value !== null) };
}

export const metadataDeployClasses = defineNativeClasses({
  name: 'apex-classes/metadata-deploy',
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
            return ctx.listOf('Metadata.Metadata', itemsOf(self));
          },
        },
      },
    });

    for (const [name, fields] of Object.entries(DATA)) r.defineClass(name, { namespace: 'Metadata', fields, json: deployJson, constructors: [blank(fields)] });
    r.defineClass('DeployCallbackContext', {
      namespace: 'Metadata',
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
