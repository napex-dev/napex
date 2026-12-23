// The ApexTrigger, FlowDefinitionView and FlowVersionView rows of the project's source triggers and active flows, so queries for them find the metadata (as apexClassRows does for classes). Values no source holds (who last modified it, and when) are null; the Ids are made up (docs/explanation/design/principles.md, level 4).

import { childText, type FlowDefinition, type SourceFile } from '@napex/mirror';
import { idFromText } from '@napex/plugin-api';
import type { SourceTrigger } from './sources.ts';

type Row = Record<string, string | number | boolean | null>;

/** The `<apiVersion>` of the `<file>-meta.xml` beside a metadata file; null without one. */
export function apiVersionOf(file: SourceFile): number | null {
  const version = /<apiVersion>\s*([\d.]+)\s*<\/apiVersion>/.exec(file.sibling(`${file.fileName}-meta.xml`)?.text() ?? '')?.[1];
  return version === undefined ? null : Number(version);
}

const idOf = (prefix: string, n: number) => `${prefix}SB2${String(n).padStart(9, '0')}`;
/** The 18-character form: a flow's DurableIds are Strings, which a query compares to the Id a bind variable holds, always in 18 characters. */
const id18Of = (prefix: string, n: number) => idFromText(idOf(prefix, n));

/** The ApexTrigger rows: one per source trigger, a library's under its namespace with the body hidden, as a package's classes are. */
export function apexTriggerRows(triggers: SourceTrigger[]): Row[] {
  return triggers.map((t, i) => {
    const on = (event: string) => (t.decl?.events as string[] | undefined)?.includes(event) ?? false;
    return {
      Id: idOf('01q', i + 1),
      Name: t.name,
      NamespacePrefix: t.namespace,
      TableEnumOrId: t.decl?.sobject ?? null,
      UsageBeforeInsert: on('before insert'),
      UsageAfterInsert: on('after insert'),
      UsageBeforeUpdate: on('before update'),
      UsageAfterUpdate: on('after update'),
      UsageBeforeDelete: on('before delete'),
      UsageAfterDelete: on('after delete'),
      UsageAfterUndelete: on('after undelete'),
      UsageIsBulk: false,
      Status: 'Active',
      IsValid: true,
      Body: t.namespace ? null : t.source,
      ApiVersion: t.apiVersion,
    };
  });
}

/** The FlowDefinitionView and FlowVersionView rows of the active flows the project holds: version 1 is the active one, its DurableId the definition's ActiveVersionId. */
export function flowViewRows(flows: FlowDefinition[]): { definitions: Row[]; versions: Row[] } {
  const definitions: Row[] = [];
  const versions: Row[] = [];
  flows.forEach((flow, i) => {
    const sep = flow.name.indexOf('__');
    const namespace = sep > 0 ? flow.name.slice(0, sep) : null;
    const definitionId = id18Of('300', i + 1);
    const versionId = id18Of('301', i + 1);
    const apiVersion = flow.apiVersion === undefined ? null : Number(flow.apiVersion);
    const description = childText(flow.node, 'description') ?? null;
    definitions.push({
      Id: definitionId,
      DurableId: definitionId,
      ApiName: namespace ? flow.name.slice(sep + 2) : flow.name,
      NamespacePrefix: namespace,
      Label: flow.label ?? null,
      Description: description,
      ProcessType: flow.processType ?? null,
      TriggerType: flow.start.triggerType ?? null,
      RecordTriggerType: flow.start.recordTriggerType ?? null,
      TriggerOrder: flow.start.triggerOrder ?? null,
      ActiveVersionId: versionId,
      LatestVersionId: versionId,
      IsActive: true,
      VersionNumber: 1,
      ManageableState: namespace ? 'installed' : 'unmanaged',
      ApiVersion: apiVersion === null ? null : Math.trunc(apiVersion),
    });
    versions.push({
      Id: versionId,
      DurableId: versionId,
      FlowDefinitionViewId: definitionId,
      Label: flow.label ?? null,
      Description: description,
      Status: 'Active',
      VersionNumber: 1,
      ProcessType: flow.processType ?? null,
      RunInMode: childText(flow.node, 'runInMode') ?? null,
      ApiVersion: apiVersion,
      ApiVersionRuntime: apiVersion,
    });
  });
  return { definitions, versions };
}
