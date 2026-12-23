// OrgLimits.getAll, OrgLimits.getMap and System.OrgLimit (cases limits/013, 014, 017): the org-wide limits, by name.
// The names, their order and the limits are a scratch org's, recorded; a value is what the org reports at the start
// of a transaction. 72 of the 75 are 0 in every recording. DailyApiRequests changes with every call, and
// PermissionSets and ContentPublicationLimit count the org's data, which a run does not have: those report 0 usage,
// the way docs/explanation/design/principles.md reports 0 for the machine values (case limits/017 records what holds: never negative, never above the limit).

import { definePlugin, integer, string, type NativeContext, type Value } from '@napex/plugin-api';

/** [name, limit], in the order the org lists them. */
const LIMITS: [string, number][] = [
  ['DailyDurableStreamingApiEvents', 10000],
  ['DailyStandardVolumePlatformEvents', 10000],
  ['HourlyPublishedStandardVolumePlatformEvents', 1000],
  ['HourlyPublishedPlatformEvents', 250000],
  ['DailyDeliveredPlatformEvents', 25000],
  ['PlatformEventTriggersWithParallelProcessing', 5],
  ['DailyDurableGenericStreamingApiEvents', 10000],
  ['DurableStreamingApiConcurrentClients', 20],
  ['PublishCallbackUsageInApex', 5242880],
  ['DailyBulkV2QueryJobs', 10000],
  ['DailyBulkV2QueryFileStorageMB', 976562],
  ['SingleEmail', 15],
  ['MassEmail', 10],
  ['DailyServiceEmailAgentforceCalls', 5000],
  ['ExternalServicesRegistrations', 700],
  ['ExternalServicesOperations', 10000],
  ['ExternalServicesObjects', 10000],
  ['ExternalServicesObjectProperties', 400000],
  ['ExternalServicesActiveOperations', 3000],
  ['ExternalServicesActiveObjects', 3000],
  ['HourlyODataCallout', 1000],
  ['HourlyLongTermIdMapping', 100000],
  ['HourlyShortTermIdMapping', 100000],
  ['DailyMetadataRetrievesWithDependencies', 25],
  ['PermissionSets', 1500],
  ['PrivateConnectOutboundCalloutHourlyLimitMB', 0],
  ['HourlyDashboardRefreshes', 200],
  ['HourlyDashboardResults', 5000],
  ['HourlyDashboardStatuses', 999999999],
  ['HourlySyncReportRuns', 500],
  ['HourlyAsyncReportRuns', 1200],
  ['HourlyElevateSyncReportRuns', 500],
  ['HourlyElevateAsyncReportRuns', 1200],
  ['ConcurrentSyncReportRuns', 20],
  ['ConcurrentAsyncGetReportInstances', 200],
  ['DailyAnalyticsDataflowJobExecutions', 60],
  ['DailyAnalyticsUploadedFilesSizeMB', 51200],
  ['AnalyticsExternalDataSizeMB', 40960],
  ['CdpAiInferenceApiMonthlyLimit', 500000000],
  ['DailyEinsteinDiscoveryPredictionsByCDC', 500000],
  ['MonthlyEinsteinDiscoveryStoryCreation', 500],
  ['DailyEinsteinDiscoveryStoryCreation', 100],
  ['DailyEinsteinDataInsightsStoryCreation', 1000],
  ['ConcurrentEinsteinDataInsightsStoryCreation', 5],
  ['ConcurrentEinsteinDiscoveryStoryCreation', 2],
  ['DailyEinsteinDiscoveryPredictAPICalls', 50000],
  ['DailyEinsteinDiscoveryOptimizationJobRuns', 25],
  ['DailyFieldServiceAppointmentOptimization', 50000],
  ['ContentDistViewLimit', 50000],
  ['ContentDistBandwidthLimitMB', 51200],
  ['ContentPublicationLimit', 200000],
  ['MaxContentDocumentsLimit', 30000000],
  ['Package2VersionCreates', 6],
  ['Package2VersionCreatesWithoutValidation', 500],
  ['ScheduledFlowRunLimit', 250000],
  ['ScheduledPathRunLimit', 250000],
  ['HourlyTimeBasedWorkflow', 1000],
  ['DailyWorkflowEmails', 525],
  ['DailyAsyncApexExecutions', 250000],
  ['DailyAsyncApexTests', 1320],
  ['DailyApexCursorLimit', 10000],
  ['DailyApexPCursorLimit', 200000],
  ['DailyApexCursorRowsLimit', 100000000],
  ['DailyDataCloudCursorLimit', 10000],
  ['DailyDataCloudCursorRowsLimit', 100000000],
  ['DailyDataCloudFlexCredits', 2147483647],
  ['DailyApiRequests', 5000000],
  ['DailyBulkApiBatches', 15000],
  ['DailyGenericStreamingApiEvents', 10000],
  ['StreamingApiConcurrentClients', 20],
  ['DailyStreamingApiEvents', 10000],
  ['DataStorageMB', 500],
  ['FileStorageMB', 50],
  ['HourlyManagedContentPublicRequests', 50000],
  ['DailyFunctionsApiCallLimit', 50000],
];

const ORG_LIMIT = { name: 'OrgLimit', args: [] };

interface OrgLimitState {
  name: string;
  limit: number;
}

const stateOf = (self: Value): OrgLimitState => (self as { v: { native: OrgLimitState } }).v.native;

/** What the org lets for a limit by name; its use is 0 (see the first line). */
export const orgLimitOf = (name: string): number => LIMITS.find(([n]) => n === name)![1];

/** 0 for all, the counted ones too (see the first line). */
const valueOf = (_ctx: NativeContext, _s: OrgLimitState): number => 0;

const limitObjects = (ctx: NativeContext): [string, Value][] => LIMITS.map(([name, limit]) => [name, ctx.newObject(ORG_LIMIT, { name, limit } satisfies OrgLimitState)]);

export const orgLimitsPlugin = definePlugin({
  name: 'stdlib/org-limits',
  register(r) {
    r.defineClass('OrgLimit', {
      namespace: 'System',
      instance: {
        getName: { params: [], returns: 'String', impl: (_ctx: NativeContext, self: Value) => string(stateOf(self).name) },
        getLimit: { params: [], returns: 'Integer', impl: (_ctx: NativeContext, self: Value) => integer(stateOf(self).limit) },
        getValue: { params: [], returns: 'Integer', impl: (ctx: NativeContext, self: Value) => integer(valueOf(ctx, stateOf(self))) },
        toString: {
          params: [],
          returns: 'String',
          impl: (ctx: NativeContext, self: Value) => {
            const s = stateOf(self);
            return string(`OrgLimit[${s.name}: consumed ${valueOf(ctx, s)} of ${s.limit}]`);
          },
        },
      },
    });
    r.defineClass('OrgLimits', {
      namespace: 'System',
      statics: {
        getAll: {
          params: [],
          returns: 'List<OrgLimit>',
          impl: (ctx: NativeContext) => {
            const out = ctx.construct({ name: 'List', args: [ORG_LIMIT] }, []);
            for (const [, l] of limitObjects(ctx)) ctx.call(out, 'add', [l]);
            return out;
          },
        },
        getMap: {
          params: [],
          returns: 'Map<String,OrgLimit>',
          impl: (ctx: NativeContext) => {
            const out = ctx.construct({ name: 'Map', args: [{ name: 'String', args: [] }, ORG_LIMIT] }, []);
            for (const [name, l] of limitObjects(ctx)) ctx.call(out, 'put', [string(name), l]);
            return out;
          },
        },
      },
    });
  },
});
