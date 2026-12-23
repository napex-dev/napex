// The standard library's plugin list: every plugin is imported, exported and listed in `stdlib` here (packages/runtime/test/stdlib-plugins.test.ts keeps the two lists equal).
import type { Plugin } from '@napex/plugin-api';
import { abortJobPlugin } from './abort-job.ts';
import { addressPlugin } from './address.ts';
import { asyncPlugin } from './async.ts';
import { authPlugin } from './auth.ts';
import { authJwtPlugin } from './auth-jwt.ts';
import { blobPlugin } from './blob.ts';
import { collectionsPlugin } from './collections.ts';
import { compressionPlugin } from './compression.ts';
import { cryptoPlugin } from './crypto.ts';
import { cursorsPlugin } from './cursors.ts';
import { databaseAccessPlugin } from './database-access.ts';
import { databaseStatementPlugin } from './database-statement.ts';
import { databaseUpsertPlugin } from './database-upsert.ts';
import { databasePlugin } from './database.ts';
import { documentedMethodsPlugin } from './documented-methods.ts';
import { domDocumentPlugin } from './dom-document.ts';
import { approvalResultsPlugin } from './approval-results.ts';
import { databaseResultTypesPlugin } from './database-result-types.ts';
import { datesPlugin } from './dates.ts';
import { describeChildrenPlugin } from './describe-children.ts';
import { describeFieldSetsPlugin } from './describe-fieldsets.ts';
import { describeFieldsPlugin } from './describe-fields.ts';
import { describePlugin } from './describe.ts';
import { domainPlugin } from './domain.ts';
import { duplicateResultsPlugin } from './duplicate-results.ts';
import { encodingPlugin } from './encoding.ts';
import { eventsPlugin } from './events.ts';
import { exceptionsPlugin } from './exceptions.ts';
import { cachePlugin } from './cache.ts';
import { featureManagementPlugin } from './featuremanagement.ts';
import { findDuplicatesPlugin } from './find-duplicates.ts';
import { installPlugin } from './install.ts';
import { quiddityPlugin } from './quiddity.ts';
import { securityPlugin } from './security.ts';
import { flowInterviewPlugin } from './flow-interview.ts';
import { changeEventHeaderPlugin } from './change-event-header.ts';
import { invocableActionPlugin } from './invocable-action.ts';
import { invocableResultsPlugin } from './invocable-results.ts';
import { formulaPlugin } from './formula.ts';
import { formulaBuilderPlugin } from './formula-builder.ts';
import { httpPlugin } from './http.ts';
import { idPlugin } from './id.ts';
import { jsonGeneratorPlugin } from './json-generator.ts';
import { jsonParserPlugin } from './json-parser.ts';
import { jsonPlugin } from './json.ts';
import { leadConvertPlugin } from './lead-convert.ts';
import { messagingPlugin } from './messaging.ts';
import { mergePlugin } from './merge.ts';
import { metadataPlugin } from './metadata.ts';
import { metadataDeployPlugin } from './metadata-deploy.ts';
import { numbersPlugin } from './numbers.ts';
import { orgLimitsPlugin } from './org-limits.ts';
import { recycleBinPlugin } from './recycle-bin.ts';
import { regexPlugin } from './regex.ts';
import { inboundEmailPlugin } from './inbound-email.ts';
import { restPlugin } from './rest.ts';
import { searchPlugin } from './search.ts';
import { selectOptionPlugin } from './select-option.ts';
import { settingsPlugin } from './settings.ts';
import { sitePlugin } from './site.ts';
import { stringTemplatePlugin } from './string-template.ts';
import { sobjectPlugin } from './sobject.ts';
import { soqlPlugin } from './soql.ts';
import { stringPlugin } from './string.ts';
import { stubsPlugin } from './stubs.ts';
import { systemPlugin } from './system.ts';
import { testDataPlugin } from './test-data.ts';
import { timeZonePlugin } from './timezone.ts';
import { triggerPlugin } from './trigger.ts';
import { typePlugin } from './type.ts';
import { undeletePlugin } from './undelete.ts';
import { urlPlugin } from './url.ts';
import { userInfoPlugin } from './userinfo.ts';
import { versionPlugin } from './version.ts';
import { standardControllerPlugin } from './standard-controller.ts';
import { standardSetControllerPlugin } from './standard-set-controller.ts';
import { visualEditorPlugin } from './visualeditor.ts';
import { visualforcePlugin } from './visualforce.ts';
import { visualforceActionPlugin } from './visualforce-action.ts';
export { visualforceComponentsOf,type VisualforceComponent } from './visualforce-components.ts';
import { webServiceCalloutPlugin } from './web-service-callout.ts';
import { xmlStreamWriterPlugin } from './xml-stream-writer.ts';

export { ORGANIZATION_ID, RUNNING_USER_ID, runningUserId } from './userinfo.ts';
export { isSetupObject } from './mixed-dml.ts';
export { orgStore, adoptRecords, splitRecords, type OrgStore, type Snapshot, type StoredRecord } from './org-store.ts';
export { settleCache } from './cache.ts';
export { auraErrorBody } from './aura-errors.ts';
export { fromAuraJson, toAuraJson, type AuraJson } from './aura-values.ts';
export { forbidDml } from './limits.ts';
export { saveChecked } from './save-access.ts';
export { loadFieldDefaults } from './new-sobject.ts';
export { classEntry, unrunEvents } from './live-notes.ts';
export { ensureRecords, setLiveCalloutMock } from './live-session.ts';
export { accessView, type AccessView } from './access-view.ts';
export { heldBy } from './held-sets.ts';
export { rowsNamed } from './org-store.ts';
export { PLATFORM } from './platform/index.ts';
export { commitFieldHistory } from './order-of-execution/field-history.ts';
export { standardPlan, STANDARD, SavePlan, createdPlanFor, type CreatedPlans, type Difference, type ObjectPlans, type PlatformFamily, type PlainVerb } from './order-of-execution/index.ts';
export { securityPlugin };
export { SeedError, parseCsv, readSeed, readSetupRecords, type Seed, type SeedFile } from './seed.ts';
export {
  abortJobPlugin,
  addressPlugin,
  approvalResultsPlugin,
  asyncPlugin,
  authPlugin,
  authJwtPlugin,
  blobPlugin,
  cachePlugin,
  collectionsPlugin,
  compressionPlugin,
  cryptoPlugin,
  cursorsPlugin,
  databaseAccessPlugin,
  databasePlugin,
  databaseResultTypesPlugin,
  databaseStatementPlugin,
  databaseUpsertPlugin,
  datesPlugin,
  describeChildrenPlugin,
  describeFieldSetsPlugin,
  describeFieldsPlugin,
  describePlugin,
  documentedMethodsPlugin,
  domDocumentPlugin,
  domainPlugin,
  duplicateResultsPlugin,
  encodingPlugin,
  eventsPlugin,
  exceptionsPlugin,
  featureManagementPlugin,
  findDuplicatesPlugin,
  installPlugin,
  quiddityPlugin,
  flowInterviewPlugin,
  changeEventHeaderPlugin,
  invocableActionPlugin,
  invocableResultsPlugin,
  formulaPlugin,
  formulaBuilderPlugin,
  httpPlugin,
  idPlugin,
  jsonGeneratorPlugin,
  jsonParserPlugin,
  jsonPlugin,
  messagingPlugin,
  mergePlugin,
  metadataPlugin,
  metadataDeployPlugin,
  numbersPlugin,
  orgLimitsPlugin,
  recycleBinPlugin,
  regexPlugin,
  inboundEmailPlugin,
  restPlugin,
  searchPlugin,
  selectOptionPlugin,
  settingsPlugin,
  sitePlugin,
  stringTemplatePlugin,
  sobjectPlugin,
  soqlPlugin,
  standardControllerPlugin,
  standardSetControllerPlugin,
  stringPlugin,
  stubsPlugin,
  systemPlugin,
  testDataPlugin,
  timeZonePlugin,
  triggerPlugin,
  typePlugin,
  undeletePlugin,
  urlPlugin,
  userInfoPlugin,
  versionPlugin,
  visualEditorPlugin,
  visualforcePlugin,
  visualforceActionPlugin,
  webServiceCalloutPlugin,
  xmlStreamWriterPlugin,
  leadConvertPlugin,
};

/** Every standard library plugin. Pass to createRuntime({ plugins: stdlib }). */
export const stdlib: Plugin[] = [
  securityPlugin,
  abortJobPlugin,
  leadConvertPlugin,
  addressPlugin,
  approvalResultsPlugin,
  asyncPlugin,
  authPlugin,
  authJwtPlugin,
  blobPlugin,
  cachePlugin,
  collectionsPlugin,
  compressionPlugin,
  cryptoPlugin,
  cursorsPlugin,
  databaseAccessPlugin,
  databasePlugin,
  databaseResultTypesPlugin,
  databaseStatementPlugin,
  databaseUpsertPlugin,
  datesPlugin,
  describeChildrenPlugin,
  describeFieldSetsPlugin,
  describeFieldsPlugin,
  describePlugin,
  documentedMethodsPlugin,
  domDocumentPlugin,
  domainPlugin,
  duplicateResultsPlugin,
  encodingPlugin,
  eventsPlugin,
  exceptionsPlugin,
  featureManagementPlugin,
  findDuplicatesPlugin,
  installPlugin,
  quiddityPlugin,
  flowInterviewPlugin,
  changeEventHeaderPlugin,
  invocableActionPlugin,
  invocableResultsPlugin,
  formulaPlugin,
  formulaBuilderPlugin,
  httpPlugin,
  idPlugin,
  jsonGeneratorPlugin,
  jsonParserPlugin,
  jsonPlugin,
  messagingPlugin,
  mergePlugin,
  metadataPlugin,
  metadataDeployPlugin,
  numbersPlugin,
  orgLimitsPlugin,
  recycleBinPlugin,
  regexPlugin,
  inboundEmailPlugin,
  restPlugin,
  searchPlugin,
  selectOptionPlugin,
  settingsPlugin,
  sitePlugin,
  stringTemplatePlugin,
  sobjectPlugin,
  soqlPlugin,
  standardControllerPlugin,
  standardSetControllerPlugin,
  stringPlugin,
  stubsPlugin,
  systemPlugin,
  testDataPlugin,
  timeZonePlugin,
  triggerPlugin,
  typePlugin,
  undeletePlugin,
  urlPlugin,
  userInfoPlugin,
  versionPlugin,
  visualEditorPlugin,
  visualforcePlugin,
  visualforceActionPlugin,
  webServiceCalloutPlugin,
  xmlStreamWriterPlugin,
];
