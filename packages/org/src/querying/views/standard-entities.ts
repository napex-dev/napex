// The standard objects EntityDefinition has a row for in a Developer Edition org, read from the recordings soql/591-594 and 600-603: by their flags and sharing models, each with its key prefix.

export const FLAGS = ['iscustomizable', 'isapextriggerable', 'istriggerable', 'isqueryable', 'issearchable', 'isidenabled', 'isfeedenabled', 'isevercreatable', 'iseverupdatable', 'iseverdeletable'] as const;

export interface StandardEntity {
  flags: string;
  models: readonly [internal: string, external: string];
  keyPrefix: string | null;
}

const ROWS: Readonly<Record<string, string>> = {
  '1111111111 ReadWriteTransfer Private': `
    Case:500 Lead:00Q`,
  '1111111111 ReadWrite Private': `
    Account:001 Contact:003 Opportunity:006 WorkOrder:0WO`,
  '1111111111 ControlledByParent ControlledByParent': `
    WorkOrderLineItem:1WL`,
  '1111111110 Read Private': `
    User:005`,
  '1111110111 ReadWrite ReadWrite': `
    DandBCompany:06E EmailMessage:02s Product2:01t Recommendation:0pr Solution:501`,
  '1111110111 ReadWrite Private': `
    Asset:02i Contract:800 CreditMemo:50g Individual:0PK Invoice:3tt JobProfile:0jp LocationGroup:0gh MaintenancePlan:1MP MessagingEndUser:0PA MessagingSession:0Mw
    OperatingHours:0OH Order:801 ProductItem:0Co ProductRequest:0TS ProductTransfer:0Lu ReturnOrder:2oN ServiceAppointment:08p ServiceCrew:1cr ServiceTerritory:0Hh
    Shift:0a0 Shipment:0OB Swarm:0sW SwarmMember:0sR TimeSheet:1ts WorkTypeGroup:0VS`,
  '1111110111 ReadSelect ReadSelect': `
    Pricebook2:01s`,
  '1111110111 Read Private': `
    ConsumptionSchedule:0Mh WorkBadgeDefinition:0W1`,
  '1111110111 Private Private': `
    ApprovalSubmission:9iP ApprovalWorkItem:9jR ApptBundleConfig:3Cv ApptBundlePolicy:7sT AttributeDefinition:0tj AttributePicklist:0v5 AuthorizationForm:0cI
    AuthorizationFormConsent:0cK AuthorizationFormDataUse:0cM BusinessBrand:1BU CommSubscription:0Xl CommSubscriptionChannelType:0eB CommSubscriptionConsent:0dY
    ContactPointConsent:0ZX ContactPointOttSvc:9Vm ContactPointTypeConsent:0ZY ContractLineOutcome:3lp ConvEntryRelatedRecordCopy:2c6 ConversationEntryCopy:2c5
    Customer:0o6 DataMaskCustomValueLibrary:9dl DataUseLegalBasis:0ZT DataUsePurpose:0ZW DynamicDataCapture:1Ey EngagementChannelType:0eF Event:00U Expense:1V4
    ExpenseReport:6g5 GeolocationBasedAction:16Q Image:4YL LegalEntity:0fw LiveAgentSession:0HK LiveChatTranscript:570 Location:131 Macro:0JZ MaintenanceWorkRule:7fc
    OutboundEngagementTemplate:20q OutboundEngmtContentRsrc:1Pk PartyConsent:0g8 PayGroup:2PG PayPeriod:2PP PrivacyRTBFRequest:13q ProcessException:2Pe
    ProductServiceCampaign:0iR QuickText:574 RecordsetFilterCriteria:0hr SchedulingWorkspace:19D Seller:0q6 SerializedProduct:0jR ServiceContract:810 ShiftPattern:1w1
    Task:00T TravelMode:5pL UnitOfMeasure:0hE WarrantyTerm:4V3 WorkPlan:0gq WorkPlanSelectionRule:0gr WorkPlanTemplate:7Iy WorkStepTemplate:4L0`,
  '1111110111 FullAccess Private': `
    Campaign:701`,
  '1111110111 ControlledByParent ControlledByParent': `
    Address:130 ApprovalSubmissionDetail:1XE ApptBundleAggrDurDnscale:52D ApptBundleAggrPolicy:7yi ApptBundlePolicySvcTerr:7b0 ApptBundlePropagatePolicy:8XA
    ApptBundleRestrictPolicy:6KP ApptBundleSortPolicy:0lU AssetAccountParticipant:4W8 AssetAction:4nL AssetActionSource:4nM AssetContactParticipant:4W9
    AssetDowntimePeriod:0gP AssetRelationship:1AR AssetStatePeriod:4nK AssetWarranty:4xo AssociatedLocation:0Kt AttributePicklistValue:0v6 AuthorizationFormText:0cN
    CommSubscriptionTiming:0al ContactPointAddress:8lW ContactPointEmail:9Vl ContactPointPhone:0Ow ContractLineItem:811 ContractLineOutcomeData:7sD Entitlement:550
    ExpenseReportEntry:3zl Idea:087 OperatingHoursHoliday:0jG ProductConsumed:0Gv ProductRequestLineItem:0Tw ProductServiceCampaignItem:23N ProductWarrantyTerm:5Uj
    RecordsetFilterCriteriaRule:0hK RecordsetFltrCritMonitor:0yH ResourceAbsence:0Hw ReturnOrderLineItem:0Sn SchedulingWorkspaceTerritory:19E ServiceCrewMember:1cm
    ServiceResourceCapacity:0Hy ServiceResourceSkill:0Hv ServiceTerritoryMember:0Hu ShiftAllocationRequest:1m0 ShiftPatternEntry:1w2 SkillRequirement:0Hx
    TimeSheetEntry:1te WorkBadge:0W2 WorkPlanTemplateEntry:8xu WorkStep:0hF`,
  '1111110110 ReadWrite Private': `
    ServiceResource:0Hn`,
  '1111110110 Private Private': `
    ContentVersion:068`,
  '1111110110 ControlledByParent ControlledByParent': `
    SerializedProductTransaction:0jM`,
  '1111010111 ReadWrite ReadWrite': `
    AppointmentTopicTimeSlot:0mS DuplicateRecordSet:0GK LiveChatVisitor:571 OpportunityContactRole:00K OpportunityLineItem:00k OrderItem:802
    ProductConsumptionSchedule:0Mq RecordAction:0Rw TenantSecurityIstgnFinding:3db TenantSecurityIstgnTmlnEntry:2IE`,
  '1111010111 ReadWrite Private': `
    ContactRequest:0Tz`,
  '1111010111 Read Private': `
    WorkThanks:0W0`,
  '1111010111 Private Private': `
    DevopsActivityLog:9Ka UnstructuredStorageSpace:1GU UserProvisioningRequest:0HP`,
  '1111010111 ControlledByParent ControlledByParent': `
    AssignedResource:03r ConsumptionRate:0Mo CreditMemoInvApplication:4sF CreditMemoLine:9yx DuplicateRecordItem:0GL InvoiceLine:5TV LocationGroupAssignment:0gx
    MaintenanceAsset:1MA MessagingSessionClient:6Mc ProductConsumedState:0pY ProductItemTransaction:0TR ProductRequired:0Gn ProductTransferState:0nw
    ResourcePreference:0Kz ServiceTerritoryLocation:1Sl ShipmentItem:0ob TimeSlot:0Gj`,
  '1111010111 ControlledByCampaign ControlledByCampaign': `
    CampaignMember:00v`,
  '1111010010 ReadWrite ReadWrite': `
    EntityMilestone:1EM`,
  '1001110111 ReadWrite Private': `
    WorkType:08q`,
  '1001110111 Read Private': `
    ShiftTemplate:0iJ`,
  '1001110111 Private Private': `
    FinanceBalanceSnapshot:2kA FinanceTransaction:0n3 FlowOrchestrationWorkItem:0jf`,
  '1001110111 ControlledByParent ControlledByParent': `
    WorkTypeGroupMember:0Wz`,
  '1001010111 ReadWrite ReadWrite': `
    CardPaymentMethod:03O DigitalWallet:1DW LeadCleanInfo:1CL Payment:0aQ PaymentAuthorization:0Xc PaymentGateway:0b0 PaymentGroup:9zx PaymentMethod:0aa
    PricebookEntry:01u Refund:0cb TenantScrIstgnContainment:9Xa TenantScrIstgnRmdnPlan:2fC TenantScrIstgnRmdnPlanItem:1hC TenantSecurityFinding:2DF
    TenantSecurityImpactedInst:2NX TenantSecurityInvestigation:2NW TenantSecurityTmlnEntry:2TL`,
  '1001010111 Read Private': `
    Workload:08S`,
  '1001010111 Private Private': `
    AlternativePaymentMethod:8Z7 FlowOrchestrationInstance:0jE FlowOrchestrationInstanceLink:1pl FlowOrchestrationStageInstance:0jF FlowOrchestrationStepInstance:0jL
    SchedulingConstraint:0hA Scorecard:01f ServiceResourcePreference:0l6`,
  '1001010111 ControlledByParent ControlledByParent': `
    AccountCleanInfo:1CA ContactCleanInfo:1CC FlowOrchestrationLog:0mZ PaymentAuthAdjustment:9tv PaymentLineInvoice:1PL RefundLinePayment:0dR ScorecardAssociation:0Qn
    ScorecardMetric:0Om ServiceAppointmentCapacityUsage:0VR`,
  '0111111111 ReadWrite ReadWrite': `
    CollaborationGroup:0F9 Topic:0TO`,
  '0111111011 Private Private': `
    ContentDocument:069`,
  '0111110111 ReadWriteTransfer Private': `
    CaseComment:00a`,
  '0111110111 ReadWrite ReadWrite': `
    AsyncOperationLog:1ao Attachment:00P FeedComment:0D7 FeedItem:0D5 IdeaComment:00a Note:002`,
  '0111110111 ReadWrite Private': `
    WorkCapacityAvailability:3kq WorkCapacityLimit:0VQ WorkCapacityUsage:0VP`,
  '0111110111 Private Private': `
    DevopsEnvironment:1Qe DevopsRequestInfo:8Mw FileBasedDataImport:20V`,
  '0111110111 ControlledByParent ControlledByParent': `
    DevopsEnvDeployment:6Sl DevopsEnvDeploymentMbr:1ZR`,
  '0111110110 ReadWrite ReadWrite': `
    CollaborationRoom:9CR`,
  '0111110011 ReadWrite ReadWrite': `
    FlowOrchestration:1Fe`,
  '0111010111 ReadWrite ReadWrite': `
    AIMetric:2ai AIRecordInsight:9qb AppAnalyticsQueryRequest:0XI ChatterMessage:03J CollabDocumentMetric:5ue CollabDocumentMetricRecord:9jf CollaborationGroupMember:0FB
    CollaborationGroupRecord:0Aa CollabTemplateMetric:4tY CollabTemplateMetricRecord:3XT CollabUserEngagementMetric:8Ne CollabUserEngmtRecordLink:2pQ
    ContentDistribution:05D ContentDocumentLink:06A ContentDocumentListViewMapping:0Vi DataAssetUsageTrackingInfo:6D9 EventRelayFeedback:7k4 ExtlRecShrStagedRecord:1jA
    GisPrvdCnctrJobObjRun:1fT MLModel:873 MLModelMetric:874 OrgMetric:3v1 SetupAssistantStep:3Ys SlackChannelRelatedRecord:1NM TenantUsageTypeMultiplierDef:1cq
    UserProvAccount:0Ni UserProvAccountStaging:0HY UserProvisioningLog:0Hs UserProvMockTarget:0HX`,
  '0111010111 ReadWrite Private': `
    StreamingChannel:0M6`,
  '0111010111 Read Private': `
    AnalyticsUserAttrFuncTkn:1P3 TableauHostMapping:0ZP`,
  '0111010111 Private Private': `
    AiJobRun:91b ConversationApiLog:1Nc MacroUsage:5ML PrivacyJobSession:8sp PrivacyObjectSession:8sq PrivacySessionRecordFailure:138 PromptAction:0bu PromptError:4Dr
    QuickTextUsage:5QL RetentionStoreUsage:1FD`,
  '0111010111 ControlledByParent ControlledByParent': `
    ConversationApiLogObjSum:1Nd EntitlementContact:0E7 FlowRecordElementOccurrence:2XP FlowRecordVersionOccurrence:10p ListEmailSentResult:0XE
    LiveChatTranscriptEvent:0DZ MLModelFactor:876 MLModelFactorComponent:877 OpportunityRelatedDeleteLog:0oe OrgMetricScanSummary:6mX ServiceReport:1SR`,
  '0111010110 Private Private': `
    OrgDeleteRequest:0dr`,
  '0111010101 ReadWrite ReadWrite': `
    Partner:00I RecommendationResponse:0rr TopicAssignment:0FT`,
  '0111010011 ControlledByParent ControlledByParent': `
    FlowOrchestrationVersion:1Ff FlowRecordElement:11M FlowRecordVersion:10v`,
  '0111010001 ReadWrite ReadWrite': `
    LoginAnomalyEventStore:1S0 UniversalAnomalyEventStore:1f2`,
  '0111010000 ReadWrite ReadWrite': `
    ChatterActivity:0ca`,
  '0110000111 ReadWriteTransfer Private': `
    CaseChangeEvent:1CE LeadChangeEvent:1CE`,
  '0110000111 ReadWrite ReadWrite': `
    AppExtensionChangeEvent:1CE BriefcaseAssignmentChangeEvent:1CE BriefcaseDefinitionChangeEvent:1CE CaseHistory2ChangeEvent:1CE CollaborationGroupRecordChangeEvent:1CE
    CollabTemplateMetricChangeEvent:1CE ConferenceNumberChangeEvent:1CE ContentDocumentLinkChangeEvent:1CE ContentFolderChangeEvent:1CE EmailMessageChangeEvent:1CE
    EmailTemplateChangeEvent:1CE EventRelationChangeEvent:1CE EventRelayConfigChangeEvent:1CE ExternalEventChangeEvent:1CE FieldServiceMobileSettingsChangeEvent:1CE
    FlowOrchestrationChangeEvent:1CE LiveChatVisitorChangeEvent:1CE ManagedContentChangeEvent:1CE ManagedContentVariantChangeEvent:1CE
    OpportunityContactRoleChangeEvent:1CE OpportunityLineItemChangeEvent:1CE OrderItemChangeEvent:1CE PricebookEntryChangeEvent:1CE ProcessInstanceChangeEvent:1CE
    ProcessInstanceStepChangeEvent:1CE Product2ChangeEvent:1CE RecommendationChangeEvent:1CE ServiceReportLayoutChangeEvent:1CE SkillChangeEvent:1CE
    UserAppInfoChangeEvent:1CE`,
  '0110000111 ReadWrite Private': `
    AccountChangeEvent:1CE AssetChangeEvent:1CE ContactChangeEvent:1CE ContractChangeEvent:1CE IndividualChangeEvent:1CE LocationGroupChangeEvent:1CE
    MaintenancePlanChangeEvent:1CE MessagingEndUserChangeEvent:1CE MessagingSessionChangeEvent:1CE OperatingHoursChangeEvent:1CE OpportunityChangeEvent:1CE
    OrderChangeEvent:1CE ProductItemChangeEvent:1CE ProductRequestChangeEvent:1CE ProductTransferChangeEvent:1CE ReturnOrderChangeEvent:1CE
    ServiceAppointmentChangeEvent:1CE ServiceCrewChangeEvent:1CE ServiceResourceChangeEvent:1CE ServiceTerritoryChangeEvent:1CE ShiftChangeEvent:1CE
    ShipmentChangeEvent:1CE TimeSheetChangeEvent:1CE WorkCapacityLimitChangeEvent:1CE WorkOrderChangeEvent:1CE WorkTypeChangeEvent:1CE`,
  '0110000111 ReadSelect ReadSelect': `
    Pricebook2ChangeEvent:1CE`,
  '0110000111 Read Private': `
    ShiftTemplateChangeEvent:1CE UserChangeEvent:1CE WorkBadgeDefinitionChangeEvent:1CE WorkThanksChangeEvent:1CE`,
  '0110000111 Private Private': `
    AttributeDefinitionChangeEvent:1CE AttributePicklistChangeEvent:1CE AuthorizationFormChangeEvent:1CE AuthorizationFormConsentChangeEvent:1CE
    AuthorizationFormDataUseChangeEvent:1CE BusinessBrandChangeEvent:1CE CalendarViewChangeEvent:1CE CommSubscriptionChangeEvent:1CE
    CommSubscriptionChannelTypeChangeEvent:1CE CommSubscriptionConsentChangeEvent:1CE ContactPointConsentChangeEvent:1CE ContactPointTypeConsentChangeEvent:1CE
    ContentDocumentChangeEvent:1CE ContentVersionChangeEvent:1CE DataUseLegalBasisChangeEvent:1CE DataUsePurposeChangeEvent:1CE DevopsRequestInfoChangeEvent:1CE
    DynamicDataCaptureChangeEvent:1CE EngagementChannelTypeChangeEvent:1CE EventChangeEvent:1CE ExpenseChangeEvent:1CE FinanceBalanceSnapshotChangeEvent:1CE
    FinanceTransactionChangeEvent:1CE FlowRecordChangeEvent:1CE GeolocationBasedActionChangeEvent:1CE ListEmailChangeEvent:1CE LiveAgentSessionChangeEvent:1CE
    LiveChatTranscriptChangeEvent:1CE LocationChangeEvent:1CE MacroChangeEvent:1CE MaintenanceWorkRuleChangeEvent:1CE PartyConsentChangeEvent:1CE PayGroupChangeEvent:1CE
    PayPeriodChangeEvent:1CE ProcessExceptionChangeEvent:1CE QuickTextChangeEvent:1CE QuickTextUsageChangeEvent:1CE RecordsetFilterCriteriaChangeEvent:1CE
    SerializedProductChangeEvent:1CE ServiceContractChangeEvent:1CE ShiftPatternChangeEvent:1CE TaskChangeEvent:1CE TodayGoalChangeEvent:1CE UnitOfMeasureChangeEvent:1CE
    UserEmailPreferredPersonChangeEvent:1CE WarrantyTermChangeEvent:1CE WorkAccessChangeEvent:1CE WorkPlanChangeEvent:1CE WorkPlanSelectionRuleChangeEvent:1CE
    WorkPlanTemplateChangeEvent:1CE WorkStepTemplateChangeEvent:1CE`,
  '0110000111 FullAccess Private': `
    CampaignChangeEvent:1CE CampaignMemberStatusChangeEvent:1CE`,
  '0110000111 ControlledByParent ControlledByParent': `
    AccountCleanInfoChangeEvent:1CE AccountContactRoleChangeEvent:1CE AddressChangeEvent:1CE AssetAccountParticipantChangeEvent:1CE AssetAttributeChangeEvent:1CE
    AssetContactParticipantChangeEvent:1CE AssetRelationshipChangeEvent:1CE AssetWarrantyChangeEvent:1CE AssignedResourceChangeEvent:1CE AssociatedLocationChangeEvent:1CE
    AttributePicklistValueChangeEvent:1CE AuthorizationFormTextChangeEvent:1CE CommSubscriptionTimingChangeEvent:1CE ContactCleanInfoChangeEvent:1CE
    ContactPointAddressChangeEvent:1CE ContactPointEmailChangeEvent:1CE ContactPointPhoneChangeEvent:1CE ContractLineItemChangeEvent:1CE
    ContractLineOutcomeDataChangeEvent:1CE DigitalSignatureChangeEvent:1CE EntitlementChangeEvent:1CE FlowOrchestrationVersionChangeEvent:1CE
    FlowRecordElementChangeEvent:1CE FlowRecordVersionChangeEvent:1CE ListEmailSentResultChangeEvent:1CE LiveChatTranscriptEventChangeEvent:1CE
    LocationGroupAssignmentChangeEvent:1CE MacroInstructionChangeEvent:1CE MaintenanceAssetChangeEvent:1CE OperatingHoursHolidayChangeEvent:1CE
    ProductConsumedChangeEvent:1CE ProductConsumedStateChangeEvent:1CE ProductItemTransactionChangeEvent:1CE ProductRequestLineItemChangeEvent:1CE
    ProductRequiredChangeEvent:1CE ProductTransferStateChangeEvent:1CE ProductWarrantyTermChangeEvent:1CE RecordsetFilterCriteriaRuleChangeEvent:1CE
    RecordsetFltrCritMonitorChangeEvent:1CE ResourceAbsenceChangeEvent:1CE ResourcePreferenceChangeEvent:1CE ReturnOrderLineItemChangeEvent:1CE
    SerializedProductTransactionChangeEvent:1CE ServiceCrewMemberChangeEvent:1CE ServiceReportChangeEvent:1CE ServiceResourceCapacityChangeEvent:1CE
    ServiceResourceSkillChangeEvent:1CE ServiceTerritoryLocationChangeEvent:1CE ServiceTerritoryMemberChangeEvent:1CE ShiftPatternEntryChangeEvent:1CE
    SkillRequirementChangeEvent:1CE TimeSheetEntryChangeEvent:1CE TimeSlotChangeEvent:1CE WorkBadgeChangeEvent:1CE WorkOrderLineItemChangeEvent:1CE
    WorkPlanTemplateEntryChangeEvent:1CE WorkStepChangeEvent:1CE`,
  '0110000111 ControlledByCampaign ControlledByCampaign': `
    CampaignMemberChangeEvent:1CE`,
  '0110000100 ReadWrite ReadWrite': `
    ActorReactiveAskRespEvent:1s9 AgentAuthLinkCompleteEvent:1uA AgentHealthAlertEvent:4KQ AiJobRunStatusEvent:91d AIPredictionEvent:0ae AnalyticsTaskStatusEvent:1JX
    ApiPrtcPolicyChangeEvent:1Z3 AssetTokenEvent:0Li AsyncOperationEvent:0Xw AsyncOperationStatus:0YD AsyncThirdPartyPaymentGatewayEvent:1sN BackgroundOpOutcomeEvent:145
    BackgroundOpStatusEvent:161 BatchApexErrorEvent:1QQ CuratedExpJobEvent:1DR CuratedExpPlanEvent:1DP DataObjectDataChgEvent:1e5 DevopsRequestInfoEvent:3fT
    DominoAppActivityEvent:1rz EmailBounceEvent:16M EngagementEvent:0Uz ExperienceDiagnosticEvent:7Zk FeatureUsageEvent:1di LoginAnomalyEvent:1Rt LogoutEventStream:0PH
    McpServerConfigurationEvent:1nD MLEngagementEvent:9Qb MLPipelineEvent:3s1 OrgLifecycleNotification:0OL PaymentPageChangeEvent:0CI PlatformStatusAlertEvent:0V2
    ProcessExceptionEvent:4v2 RemoteKeyCalloutEvent:0VA UniversalAnomalyEvent:1f1 WorkItemEvent:1nZ`,
  '0001111111 ReadWrite ReadWrite': `
    EmailContent:6RO`,
  '0001110111 ReadWrite ReadWrite': `
    ApexClass:01p ApexComponent:099 ApexPage:066 ApexTrigger:01q BusinessHours:01m ContentTaxonomyTerm:15d Dashboard:01Z Document:015 EmailTemplate:00X
    EnhancedLetterhead:0Rn ExternalClientApplication:0xI Folder:00l Group:00G GtwyProvPaymentMethodType:1gp Holiday:0C0 ManagedContentVariant:9Ps
    MsgChannelLanguageKeyword:3Or PaymentGatewayProvider:0cJ PermissionSet:0PS PermissionSetGroup:0PG PermissionSetLicense:0PL ProcessDefinition:04a Profile:00e
    Prompt:0bs PromptVersion:0bt Report:00O Skill:0C5 SlaProcess:552 StaticResource:081 UserLicense:100 UserRole:00E WebLink:00b`,
  '0001110111 Read Read': `
    Calendar:023`,
  '0001110111 Private Private': `
    ListEmail:0XB ListView:00B UserDefinedLabel:0vm UserEmailPreferredPerson:0UV`,
  '0001110110 ReadWrite ReadWrite': `
    ContentHubItem:0CH MessagingChannel:0Mj RecordType:012 UserAppMenuItem:07p`,
  '0001110110 Read Private': `
    SfdcPartnerSbscrOffer:1ZD`,
  '0001110011 Private Private': `
    FlowRecord:2aF`,
  '0001110000 ReadWrite ReadWrite': `
    AssignmentRule:01Q ConnectedApplication:0H4 DuplicateRule:0Bm SetupAuditTrail:0Ym`,
  '0001100111 ReadWrite ReadWrite': `
    TabDefinition:0KD`,
  '0001100110 ReadWrite ReadWrite': `
    EntityDefinition:4ie FieldDefinition:4fe`,
  '0001011111 ReadWrite ReadWrite': `
    DirectMessage:05y Site:0DM`,
  '0001010111 ReadWriteTransfer Private': `
    CaseTeamMember:0B6 CaseTeamRole:0B7 CaseTeamTemplate:0B4 CaseTeamTemplateMember:0B5`,
  '0001010111 ReadWrite ReadWrite': `
    AccountShare:00r ActionLinkGroupTemplate:07g ActionLinkTemplate:07l ActiveFeatureLicenseMetric:5H2 ActivePermSetLicenseMetric:5H1 ActiveProfileMetric:5H0
    AdditionalNumber:04m AIDataDefinition:6BX AIModel:0Lx AIModelDefinition:0Qm AIModelGraph:0Vv AIPredictionDefinition:0Pq AIState:2mp Announcement:0Bt
    ApexEmailNotification:06j ApexTestResult:07M ApexTestResultLimits:05n ApexTestRunResult:05m ApexTestSuite:05F AppExtension:0Mg AppUsageAssignment:0j8 AssetShare:70a
    AuraDefinition:0Ad AuraDefinitionBundle:0Ab AuthProvider:0SO AuthProvParamFwdAllowlist:1Dg BackgroundOperation:08P BrandingSet:0Lw BrandingSetProperty:0Ly
    BrandTemplate:016 BriefcaseDefinition:1rY BriefcaseRule:1rX BriefcaseRuleFilter:1rZ BrowserPolicyViolation:19y CallCoachingMediaProvider:0hn CampaignShare:08s
    CaseContactRole:03j CaseShare:01n CategoryData:02o CategoryNode:02n CategoryNodeLocalization:01j ChatRetirementRdyMetrics:8JY ChatterConversation:03M
    ChatterConversationMember:03N ChatterExtension:0MY ChatterExtensionConfig:0Ob ChatterExtensionLocalization:01j CollaborationGroupMemberRequest:0I5
    ConferenceNumber:0Ah ContactShare:03s ContentAsset:03S ContentBody:05T ContentDistributionView:05H ContentFolder:07H ContentFolderMember:07I ContentTaxonomy:15b
    ContentTaxonomyTermRelationshipType:15c ContentVersionRenditionContent:05K ContentWorkspace:058 ContentWorkspaceDoc:059 ContentWorkspaceMember:05A
    ContentWorkspacePermission:05P ContextParamMap:15z ContractContactRole:02a Conversation:0dw ConversationEntry:0Zy ConversationParticipant:0ec
    ConvIntelligenceSignalRule:5d3 ConvIntelligenceSignalSubRule:8Q2 ConvMessageSendRequest:1sr CorsWhitelistEntry:074 CspTrustedSite:08y CustomBrand:07W
    CustomBrandAsset:07X CustomHelpMenuItem:2Ca CustomHelpMenuSection:2Cx CustomHttpHeader:0XH CustomNotificationType:0ML CustomPermission:0CP
    CustomPermissionDependency:0PD CustomReportType:070 CustomReportTypeLocalization:01j DashboardComponent:01a DashboardComponentLocalization:01j
    DashboardLocalization:01j DataAssessmentMetric:03P DatacloudAddress:07m DatacloudCompany:09K DatacloudContact:08C DatacloudDandBCompany:09N DatacloudOwnedEntity:09O
    DatacloudPurchaseUsage:09F DataWeaveResource:7FY DeleteEvent:00C DirectMessageMember:05z Domain:0I4 DomainSite:0Jf EmailCapture:06F EmailDomainFilter:0T6
    EmailDomainKey:09P EmailMessageRelation:0CZ EmailRelay:26Z EmailServicesAddress:093 EmailServicesFunction:091 EngmtChannelTypeSettings:19I EntitlementTemplate:551
    EventRelation:0RE EventRelayConfig:7k2 EvfPipelineSubTaskDetails:99v ExternalDataSource:0XC ExternalDataSrcDescriptor:6Ay ExternalDataUserAuth:0XU ExternalEvent:0AY
    ExtlClntAppAndroidPushConfig:1Dh ExtlClntAppApplePushConfig:1DJ ExtlClntAppMobileSettings:38z ExtlClntAppMobPlcyConfig:8AQ ExtlClntAppNotifSettings:15x
    ExtlClntAppNotifType:18N ExtlClntAppOauthConsumer:13P ExtlClntAppOauthIpRange:6Wj ExtlClntAppOauthPlcyAttr:15g ExtlClntAppOauthPlcyCnfg:0yO
    ExtlClntAppOauthPlcyCustmScp:1Cb ExtlClntAppOauthSecuritySettings:8Hb ExtlClntAppOauthSecurityTokenIpRange:8Ti ExtlClntAppOauthSetAttr:15h
    ExtlClntAppOauthSetCustmScp:1Cf ExtlClntAppOauthSettings:3SN ExtlClntAppPlcyCnfg:196 ExtlClntAppPushPolicyConfig:1HP ExtlClntAppPushSettings:1Cg FeedAttachment:08M
    FeedPollVote:09B FieldMappingConfig:1MB FieldMappingConfigItem:1Lu FieldPermissions:01k FieldServiceMobileExtension:1ME FieldServiceMobileSettings:0Mf
    FieldServiceOrgSettings:0UJ FieldSvcAddlMobSettings:8Gc FileSearchActivity:06h FiscalYearSettings:022 FldSvcObjChg:1JF FldSvcObjChgDtl:1Iu IdpEventLog:0Yu
    IframeWhiteListUrl:6TS IndividualShare:0T5 InstalledMobileApp:0El IPAddressRange:9s4 KnowledgeArticle:kA# LeadShare:01o LicenseDefinitionCustomPermission:8LP
    LightningExperienceTheme:0S1 LightningOnboardingConfig:7MM ListViewChart:0Dd LiveChatSensitiveDataRule:0GO MailmergeTemplate:01H ManagedContentChannel:0ap
    ManagedContentSpace:0Zu MatchingInformation:0Ib MilestoneType:557 MlFeatureValueMetric:48i MLMigration:9zO MobilePushServiceDevice:0FG MobileSettingsAssignment:00M
    MutingPermissionSet:0QM MyDomainDiscoverableLogin:4hy NamedCredential:0XA OauthCustomScope:7ud OauthCustomScopeApp:7ue OauthTokenExchangeHandler:17Z
    OauthTokenExchHandlerApp:17z ObjectPermissions:110 OnboardingMetrics:0UG OpportunityCompetitor:00J OpportunityHistory:008 OpportunityShare:00t OrderShare:0Fy
    OrgWideEmailAddress:0D2 OutboundEngagementTmplView:1z9 PackageConversion:2pc PackageLicense:050 Participant:0lH PaymentGatewayLog:0Xt Period:026
    PermissionSetAssignment:0Pa PermissionSetLicenseAssign:2LA PermissionSetLicenseDefinition:8CL PermissionSetTabSetting:01P PlatformCachePartition:0Er
    PlatformCachePartitionType:0Ev PrivacyPolicy:8so PrivacyPolicyDefinition:8sk ProcessFlowMigration:11Q ProcessInstance:04g ProcessInstanceNode:0OO
    ProcessInstanceWorkitem:04i ProcessNode:04b ProductEntitlementTemplate:0E9 PromptLocalization:01j PromptVersionLocalization:01j PushTopic:0IF
    RecordTypeLocalization:01j RedirectWhitelistUrl:9V6 ReplyEmailSettings:20l ReportHierarchyObjectField:1jh ReportLocalization:01j S2XEventMap:0GS
    SchedulingObjective:0no SchedulingObjectiveParameter:0np SchedulingRule:0Md SchedulingRuleParameter:0hm Scontrol:01N ScontrolLocalization:01j SearchActivity:0JO
    SearchPromotionRule:0MD SecurityCustomBaseline:09v SecurityHealthCheckAlertRecipient:1d2 SecurityHealthCheckResult:2XZ SPSamlAttributes:0J4
    ServiceSetupProvisioning:9gd SiteIframeWhiteListUrl:0Xs SiteRedirectMapping:0H0 SkillType:13B Stamp:1ST StampAssignment:1SA StampLocalization:01j
    TenantScrAIPrmptInjection:2XY TenantSecurityAIGtwyUsage:8OG TenantSecurityAlertRuleSelectedTenant:3wq TenantSecurityAnomaly:2be TenantSecurityApiAnomaly:8aa
    TenantSecurityCertificate:40y TenantSecurityClientApp:3CA TenantSecurityConfigAgent:8OH TenantSecurityConnectedApp:4UI TenantSecurityCredentialStuffing:8cs
    TenantSecurityCustomMetricDetail:8oc TenantSecurityCustomMetricSetup:4B8 TenantSecurityCustomMetricStat:4b8 TenantSecurityEncryptedField:39y
    TenantSecurityEncryptionPolicy:84j TenantSecurityFeature:92r TenantSecurityFieldClsfn:1YN TenantSecurityGuestUserAnomaly:67A
    TenantSecurityHealthCheckBaselineTrend:2Em TenantSecurityHealthCheckDetail:4T9 TenantSecurityHealthCheckTrend:1qt TenantSecurityLicense:0VN TenantSecurityLogin:7Te
    TenantSecurityLoginIpRangeTrend:14H TenantSecurityMcpServer:9js TenantSecurityMetricDetail:8al TenantSecurityMetricDetailLink:9oc TenantSecurityMobilePolicyTrend:8ih
    TenantSecurityMonitorMetric:4a8 TenantSecurityNotification:4ym TenantSecurityNotificationRule:2ZA TenantSecurityPackage:7T2 TenantSecurityPolicy:7po
    TenantSecurityPolicyChange:4UK TenantSecurityPolicyChangeLog:7pc TenantSecurityPolicyDeployment:7pd TenantSecurityPolicySelectedTenant:7ps
    TenantSecurityReportAnomaly:8ra TenantSecurityRiskSpec:8RS TenantSecuritySessionHijacking:8sh TenantSecurityTenantChangeLog:1wF TenantSecurityTenantInfo:2Y8
    TenantSecurityTransactionPolicyTrend:2nd TenantSecurityTrigTransactionSecurityPol:8OC TenantSecurityTrustedIpRangeTrend:8d6 TenantSecurityUserActivity:4TN
    TenantSecurityUserPerm:1Vh TenantUsageEntitlement:0UT TestSuiteMembership:0Hd ThreatDetectionFeedback:0hY TopicLocalization:01j TopicUserEvent:0te
    TransactionSecurityPolicy:0NI TwoFactorInfo:0HN UserAppInfo:0Ds UserListView:0Na UserListViewCriterion:0JU UserLogin:0Yw UserPackageLicense:051 UserPreference:03u
    UserProvisioningConfig:0Je UserShare:0N2 VisualforceAccessMetrics:0OP Vote:083 WebLinkLocalization:01j WorkDemographic:0cL`,
  '0001010111 ReadWrite Private': `
    ContactRequestShare:02c CreditMemoShare:02c InvoiceShare:02c JobProfileShare:02c LocationGroupShare:02c MaintenancePlanShare:02c MessagingEndUserShare:02c
    MessagingSessionShare:02c OperatingHoursShare:02c ProductItemShare:02c ProductRequestShare:02c ProductTransferShare:02c ReturnOrderShare:02c
    ServiceAppointmentShare:02c ServiceCrewShare:02c ServiceResourceShare:02c ServiceTerritoryShare:02c ShiftShare:02c ShipmentShare:02c StreamingChannelShare:02c
    SwarmMemberShare:02c SwarmShare:02c TimeSheetShare:02c WorkCapacityAvailabilityShare:02c WorkCapacityLimitShare:02c WorkCapacityUsageShare:02c WorkOrderShare:02c
    WorkTypeGroupShare:02c WorkTypeShare:02c`,
  '0001010111 Read Private': `
    AnalyticsUserAttrFuncTknShare:02c ConsumptionScheduleShare:02c FlowTestResult:2hU FlowTestResultShare:02c SfdcPartnerSbscrOfferShare:02c ShiftTemplateShare:02c
    TableauHostMappingShare:02c WorkBadgeDefinitionShare:02c WorkforceCapacity:0YF WorkforceCapacityShare:02c WorkForecastRun:0ZN WorkForecastRunShare:02c
    WorkloadShare:02c WorkThanksShare:02c`,
  '0001010111 Private Private': `
    ActivityRecurrence2:828 ActivityRecurrence2ExceptionShare:02c ActivityRecurrence2Share:02c AiJobRunItem:91c AiJobRunItemShare:02c AiJobRunShare:02c
    AlternativePaymentMethodShare:02c ApprovalSubmissionShare:02c ApprovalWorkItemShare:02c ApptBundleConfigShare:02c ApptBundlePolicyShare:02c
    AttributeDefinitionShare:02c AttributePicklistShare:02c AuthorizationFormConsentShare:02c AuthorizationFormDataUseShare:02c AuthorizationFormShare:02c
    BusinessBrandShare:02c CalendarView:03A CalendarViewShare:02c CommSubscriptionChannelTypeShare:02c CommSubscriptionConsentShare:02c CommSubscriptionShare:02c
    ContactPointConsentShare:02c ContactPointOttSvcShare:02c ContactPointTypeConsentShare:02c ContractLineOutcomeShare:02c ConvEntryRelatedRecordCopyShare:02c
    ConversationApiLogShare:02c ConversationEntryCopyShare:02c CustomerShare:02c DataMaskCustomValueLibraryShare:02c DataUseLegalBasisShare:02c DataUsePurposeShare:02c
    DevopsActivityLogShare:02c DevopsEnvironmentShare:02c DevopsRequestInfoShare:02c EngagementChannelTypeShare:02c ExpenseReportShare:02c ExpenseShare:02c
    ExternalEventMapping:08N ExternalEventMappingShare:02c FileBasedDataImportShare:02c FinanceBalanceSnapshotShare:02c FinanceTransactionShare:02c FlowInterview:0Fo
    FlowInterviewLogShare:02c FlowInterviewShare:02c FlowOrchestrationInstanceLinkShare:02c FlowOrchestrationInstanceShare:02c FlowOrchestrationStageInstanceShare:02c
    FlowOrchestrationStepInstanceShare:02c FlowOrchestrationWorkItemShare:02c FlowRecordShare:02c GeolocationBasedActionShare:02c ImageShare:02c LegalEntityShare:02c
    ListEmailShare:02c LiveAgentSessionShare:02c LiveChatTranscriptShare:02c LocationShare:02c MacroShare:02c MacroUsageShare:02c MaintenanceWorkRuleShare:02c
    OrgDeleteRequestShare:02c OutboundEngagementTemplateShare:02c OutboundEngmtContentRsrcShare:02c PartyConsentShare:02c PayGroupShare:02c PayPeriodShare:02c
    PrivacyJobSessionShare:02c PrivacyObjectSessionShare:02c PrivacyRTBFRequestShare:02c PrivacySessionRecordFailureShare:02c ProcessExceptionShare:02c
    ProductServiceCampaignShare:02c PromptActionShare:02c PromptErrorShare:02c QuickTextShare:02c QuickTextUsageShare:02c RecordsetFilterCriteriaShare:02c
    RetentionStoreUsageShare:02c SchedulingConstraintShare:02c SchedulingWorkspaceShare:02c ScorecardShare:02c SellerShare:02c SerializedProductShare:02c
    ServiceContractShare:02c ServiceResourcePreferenceShare:02c ShiftPatternShare:02c TodayGoal:0Jz TodayGoalShare:02c TravelModeShare:02c UnitOfMeasureShare:02c
    UnstructuredStorageSpaceShare:02c UserAppMenuCustomization:0Nw UserAppMenuCustomizationShare:02c UserDefinedLabelAssignment:0vn UserDefinedLabelAssignmentShare:02c
    UserDefinedLabelShare:02c UserEmailPreferredPersonShare:02c UserLocalWebServerIdentity:1I9 UserLocalWebServerIdentityShare:02c UserProvisioningRequestShare:02c
    WarrantyTermShare:02c WorkAccess:0W5 WorkAccessShare:02c WorkPlanSelectionRuleShare:02c WorkPlanShare:02c WorkPlanTemplateShare:02c WorkStepTemplateShare:02c
    DynamicDataCaptureShare:02c`,
  '0001010111 FullAccess Private': `
    CampaignMemberStatus:01Y`,
  '0001010111 ControlledByParent ControlledByParent': `
    AccountContactRole:02Z AIInsightAction:9qd AIInsightFeedback:9bq AIInsightReason:0T2 AIInsightReasonMLModelFactor:222 AIInsightValue:9qc AssetStatePeriodAttribute:14Z
    ContactPointAddressShare:02c ContactPointEmailShare:02c ContactPointPhoneShare:02c DataAssessmentFieldMetric:03Q DataAssessmentValueMetric:03R ExpressionFilter:1GS
    ExpressionFilterCriteria:8BM FlowRecordRelation:31z FlowStageRelation:31y ListEmailIndividualRecipient:0XF ListEmailRecipientSource:0XD MacroInstruction:0Ji
    MessagingSessionMetrics:5Mw ObjectMilestonePauseTime:1YR WorkforceCapacityUnit:0YP WorkForecastDemogRun:0ba WorkloadUnit:0Y9`,
  '0001010110 ReadWrite ReadWrite': `
    ApexTestQueueItem:709 BusinessProcess:019 DataEncryptionKey:1Pj DocumentAttachmentMap:05X ExternalEncryptionRootKey:48q ListViewChartInstance:0De
    MessagingChannelUsage:0gL MobileApplicationDetail:0IW MsgChannelUsageExternalOrg:0od OauthToken:0CQ Organization:00D PlatformAction:0JV TenantSecret:02G
    Translation:01h TwoFactorMethodsInfo:0Kg TwoFactorTempCode:05g`,
  '0001010110 Private Private': `
    FlowInterviewLog:8gZ`,
  '0001010110 ControlledByParent ControlledByParent': `
    AIError:2mn FlowInterviewLogEntry:0f6 SfdcPartnerSbscrOfferItem:1ZF`,
  '0001010101 ReadWriteTransfer Private': `
    CaseHistory:017 CaseTeamTemplateRecord:0B8 LeadHistory:017`,
  '0001010101 ReadWrite ReadWrite': `
    AccountPartner:00I AppointmentTopicTimeSlotHistory:017 AuthConfigProviders:07U BriefcaseAssignment:5LH CaseSolution:010 CollaborationInvitation:0H1
    ContentTaxonomyRelatedTerm:15j ContentTaxonomyTermRelatedTerm:15e EntityMilestoneHistory:017 EntitySubscription:0E8 EventLogFile:0AT GrantedByLicense:06d
    GroupMember:011 OpportunityPartner:00I OrderItemHistory:017 OrgEmailAddressSecurity:0D3 PermissionSetGroupComponent:0PM PricebookEntryHistory:017 Product2History:017
    QueueSobject:03g SessionPermSetActivation:5Pa SetupEntityAccess:0J0 SiteHistory:017 SolutionHistory:017 ThirdPartyAccountLink:0Jr`,
  '0001010101 ReadWrite Private': `
    AccountHistory:017 AssetHistory:017 ContactHistory:017 ContractHistory:017 CreditMemoHistory:017 IndividualHistory:017 InvoiceHistory:017 JobProfileHistory:017
    LocationGroupHistory:017 MaintenancePlanHistory:017 MessagingEndUserHistory:017 MessagingSessionHistory:017 OperatingHoursHistory:017 OpportunityFieldHistory:017
    OrderHistory:017 ProductItemHistory:017 ProductRequestHistory:017 ProductTransferHistory:017 ReturnOrderHistory:017 ServiceAppointmentHistory:017
    ServiceCrewHistory:017 ServiceResourceHistory:017 ServiceTerritoryHistory:017 ShiftHistory:017 ShipmentHistory:017 SwarmHistory:017 SwarmMemberHistory:017
    TimeSheetHistory:017 WorkCapacityLimitHistory:017 WorkOrderHistory:017 WorkTypeGroupHistory:017 WorkTypeHistory:017`,
  '0001010101 ReadSelect ReadSelect': `
    Pricebook2History:017`,
  '0001010101 Read Private': `
    ConsumptionScheduleHistory:017 SfdcPartnerSbscrOfferHistory:017 UserHistory:017 WorkBadgeDefinitionHistory:017`,
  '0001010101 Private Private': `
    ActivityRecurrence2Exception:82B ApprovalSubmissionHistory:017 ApprovalWorkItemHistory:017 ApptBundleConfigHistory:017 AttributeDefinitionHistory:017
    AttributePicklistHistory:017 AuthorizationFormConsentHistory:017 AuthorizationFormDataUseHistory:017 AuthorizationFormHistory:017
    CommSubscriptionChannelTypeHistory:017 CommSubscriptionConsentHistory:017 CommSubscriptionHistory:017 ContactPointConsentHistory:017
    ContactPointTypeConsentHistory:017 ContentDocumentHistory:017 ContentVersionHistory:017 ContractLineOutcomeHistory:017 DataUseLegalBasisHistory:017
    DataUsePurposeHistory:017 DevopsEnvironmentHistory:017 DevopsRequestInfoHistory:017 EngagementChannelTypeHistory:017 ExpenseHistory:017 ExpenseReportHistory:017
    FlowRecordHistory:017 GeolocationBasedActionHistory:017 ImageHistory:017 LiveAgentSessionHistory:017 LiveChatTranscriptHistory:017 LocationHistory:017
    MacroHistory:017 MaintenanceWorkRuleHistory:017 PartyConsentHistory:017 PayGroupHistory:017 PayPeriodHistory:017 PrivacyRTBFRequestHistory:017
    ProductServiceCampaignHistory:017 QuickTextHistory:017 RecordsetFilterCriteriaHistory:017 SellerHistory:017 SerializedProductHistory:017 ServiceContractHistory:017
    ServiceResourcePreferenceHistory:017 ShiftPatternHistory:017 WarrantyTermHistory:017 WorkPlanHistory:017 WorkPlanSelectionRuleHistory:017 WorkPlanTemplateHistory:017
    WorkStepTemplateHistory:017 DynamicDataCaptureHistory:017 LegalEntityHistory:017`,
  '0001010101 FullAccess Private': `
    CampaignHistory:017`,
  '0001010101 ControlledByParent ControlledByParent': `
    AddressHistory:017 AssetAccountParticipantHistory:017 AssetContactParticipantHistory:017 AssetDowntimePeriodHistory:017 AssetRelationshipHistory:017
    AssetWarrantyHistory:017 AssignedResourceHistory:017 AssociatedLocationHistory:017 AttributePicklistValueHistory:017 AuthorizationFormTextHistory:017
    CommSubscriptionTimingHistory:017 ConsumptionRateHistory:017 ContactPointAddressHistory:017 ContactPointEmailHistory:017 ContactPointPhoneHistory:017
    ContractLineItemHistory:017 CreditMemoLineHistory:017 DevopsEnvDeploymentHistory:017 DevopsEnvDeploymentMbrHistory:017 DigitalSignature:1DS EntitlementHistory:017
    ExpenseReportEntryHistory:017 InvoiceLineHistory:017 MaintenanceAssetHistory:017 OperatingHoursHolidayHistory:017 PaymentLineInvoiceHistory:017
    ProductConsumedHistory:017 ProductConsumedStateHistory:017 ProductItemTransactionHistory:017 ProductRequestLineItemHistory:017 ProductRequiredHistory:017
    ProductServiceCampaignItemHistory:017 ProductTransferStateHistory:017 ProductWarrantyTermHistory:017 RecordsetFltrCritMonitorHistory:017 ResourceAbsenceHistory:017
    ResourcePreferenceHistory:017 ReturnOrderLineItemHistory:017 SerializedProductTransactionHistory:017 ServiceAppointmentCapacityUsageHistory:017
    ServiceCrewMemberHistory:017 ServiceReportHistory:017 ServiceResourceCapacityHistory:017 ServiceResourceSkillHistory:017 ServiceTerritoryLocationHistory:017
    ServiceTerritoryMemberHistory:017 SfdcPartnerSbscrOfferItemHistory:017 ShiftPatternEntryHistory:017 ShipmentItemHistory:017 SkillRequirementHistory:017
    TimeSheetEntryHistory:017 TimeSlotHistory:017 WorkOrderLineItemHistory:017 WorkPlanTemplateEntryHistory:017 WorkStepHistory:017 WorkTypeGroupMemberHistory:017
    ApprovalSubmissionDetailHistory:017 RefundLinePaymentHistory:017 ShiftAllocationRequestHistory:017`,
  '0001010100 ReadWrite ReadWrite': `
    CallCenter:04v ProcessInstanceStep:04h`,
  '0001010011 ReadWrite ReadWrite': `
    AppMenuItem:0DS CaseMilestone:555 LoginGeo:04F LoginHistory:0Ya RecentlyViewed`,
  '0001010001 ReadWriteTransfer Private': `
    CaseFeed:0D5 LeadFeed:0D5`,
  '0001010001 ReadWrite ReadWrite': `
    AIApplication:0Pp AIApplicationConfig:6S9 ApexLog:07L ApiAnomalyEventStore:0j6 ApiAnomalyEventStoreFeed:0D5 AppointmentTopicTimeSlotFeed:0D5 AuthSession:0Ak
    ClientBrowser:713 CollaborationGroupFeed:0D5 ContentDocumentSubscription:057 ContentNotification:05V ContentUserSubscription:05S ContentVersionComment:05C
    ContentVersionRating:05J ContentWorkspaceSubscription:05R CredentialStuffingEventStore:0fj CredentialStuffingEventStoreFeed:0D5 DashboardComponentFeed:0D5
    DashboardFeed:0D5 DirectMessageFeed:0D5 EmailContentFeed:0D5 EnhancedLetterheadFeed:0D5 EntityMilestoneFeed:0D5 GuestUserAnomalyEventStore:18z
    GuestUserAnomalyEventStoreFeed:0D5 LoginAnomalyEventStoreFeed:0D5 LoginIp:710 ManagedContent:20Y MLPredictionDefinition:6gt MLRecommendationDefinition:7gh
    OrderItemFeed:0D5 PaymentFeed:0D5 Product2Feed:0D5 ReportAnomalyEventStore:0Z7 ReportAnomalyEventStoreFeed:0D5 ReportFeed:0D5 SecurityDefenseActionEventStore:9nc
    SessionHijackingEventStore:0Zj SessionHijackingEventStoreFeed:0D5 SiteFeed:0D5 SolutionFeed:0D5 ThreatDetectionFeedbackFeed:0D5 TopicFeed:0D5
    UniversalAnomalyEventStoreFeed:0D5 VerificationHistory:0Qt`,
  '0001010001 ReadWrite Private': `
    AccountFeed:0D5 AssetFeed:0D5 ContactFeed:0D5 ContractFeed:0D5 CreditMemoFeed:0D5 InvoiceFeed:0D5 JobProfileFeed:0D5 LocationGroupFeed:0D5 MaintenancePlanFeed:0D5
    MessagingSessionFeed:0D5 OperatingHoursFeed:0D5 OpportunityFeed:0D5 OrderFeed:0D5 ProductItemFeed:0D5 ProductRequestFeed:0D5 ProductTransferFeed:0D5
    ReturnOrderFeed:0D5 ServiceAppointmentFeed:0D5 ServiceCrewFeed:0D5 ServiceResourceFeed:0D5 ServiceTerritoryFeed:0D5 ShiftFeed:0D5 ShipmentFeed:0D5 SwarmFeed:0D5
    SwarmMemberFeed:0D5 TimeSheetFeed:0D5 WorkCapacityAvailabilityFeed:0D5 WorkCapacityLimitFeed:0D5 WorkCapacityUsageFeed:0D5 WorkOrderFeed:0D5 WorkTypeFeed:0D5
    WorkTypeGroupFeed:0D5`,
  '0001010001 Read Read': `
    ContentTagSubscription:05Q`,
  '0001010001 Read Private': `
    ConsumptionScheduleFeed:0D5 UserFeed:0D5 WorkBadgeDefinitionFeed:0D5`,
  '0001010001 Private Private': `
    ApprovalSubmissionFeed:0D5 ApprovalWorkItemFeed:0D5 ApptBundleConfigFeed:0D5 ApptBundlePolicyFeed:0D5 AttributeDefinitionFeed:0D5 AttributePicklistFeed:0D5
    CommSubscriptionChannelTypeFeed:0D5 CommSubscriptionConsentFeed:0D5 CommSubscriptionFeed:0D5 ContentDocumentFeed:0D5 ContractLineOutcomeFeed:0D5
    DevopsEnvironmentFeed:0D5 DevopsRequestInfoFeed:0D5 EngagementChannelTypeFeed:0D5 EventFeed:0D5 ExpenseFeed:0D5 ExpenseReportFeed:0D5 GeolocationBasedActionFeed:0D5
    ImageFeed:0D5 LiveChatTranscriptFeed:0D5 LocationFeed:0D5 MaintenanceWorkRuleFeed:0D5 OutboundEngmtContentRsrcFeed:0D5 PartyConsentFeed:0D5 PayGroupFeed:0D5
    PayPeriodFeed:0D5 PrivacyRTBFRequestFeed:0D5 ProductServiceCampaignFeed:0D5 RecordsetFilterCriteriaFeed:0D5 SchedulingWorkspaceFeed:0D5 SerializedProductFeed:0D5
    ServiceContractFeed:0D5 ServiceResourcePreferenceFeed:0D5 ShiftPatternFeed:0D5 TaskFeed:0D5 TravelModeFeed:0D5 WarrantyTermFeed:0D5 WorkPlanFeed:0D5
    WorkPlanSelectionRuleFeed:0D5 WorkPlanTemplateFeed:0D5 WorkStepTemplateFeed:0D5 DynamicDataCaptureFeed:0D5 LegalEntityFeed:0D5`,
  '0001010001 FullAccess Private': `
    CampaignFeed:0D5`,
  '0001010001 ControlledByParent ControlledByParent': `
    ApprovalSubmissionDetailFeed:0D5 ApptBundleAggrDurDnscaleFeed:0D5 ApptBundleAggrPolicyFeed:0D5 ApptBundlePolicySvcTerrFeed:0D5 ApptBundlePropagatePolicyFeed:0D5
    ApptBundleRestrictPolicyFeed:0D5 ApptBundleSortPolicyFeed:0D5 AssetAccountParticipantFeed:0D5 AssetContactParticipantFeed:0D5 AssetDowntimePeriodFeed:0D5
    AssetRelationshipFeed:0D5 AssetWarrantyFeed:0D5 AssignedResourceFeed:0D5 AttributePicklistValueFeed:0D5 AuthorizationFormTextFeed:0D5 CommSubscriptionTimingFeed:0D5
    ContractLineItemFeed:0D5 CreditMemoInvApplicationFeed:0D5 CreditMemoLineFeed:0D5 DevopsEnvDeploymentFeed:0D5 DevopsEnvDeploymentMbrFeed:0D5 EntitlementFeed:0D5
    ExpenseReportEntryFeed:0D5 InvoiceLineFeed:0D5 MaintenanceAssetFeed:0D5 OperatingHoursHolidayFeed:0D5 ProductConsumedFeed:0D5 ProductItemTransactionFeed:0D5
    ProductRequestLineItemFeed:0D5 ProductRequiredFeed:0D5 ProductServiceCampaignItemFeed:0D5 ProductWarrantyTermFeed:0D5 RecordsetFltrCritMonitorFeed:0D5
    ResourceAbsenceFeed:0D5 ResourcePreferenceFeed:0D5 ReturnOrderLineItemFeed:0D5 SchedulingWorkspaceTerritoryFeed:0D5 SerializedProductTransactionFeed:0D5
    ServiceAppointmentCapacityUsageFeed:0D5 ServiceCrewMemberFeed:0D5 ServiceResourceCapacityFeed:0D5 ServiceResourceSkillFeed:0D5 ServiceTerritoryLocationFeed:0D5
    ServiceTerritoryMemberFeed:0D5 ShiftAllocationRequestFeed:0D5 ShiftPatternEntryFeed:0D5 ShipmentItemFeed:0D5 SkillRequirementFeed:0D5 TimeSheetEntryFeed:0D5
    WorkOrderLineItemFeed:0D5 WorkPlanTemplateEntryFeed:0D5 WorkStepFeed:0D5 WorkTypeGroupMemberFeed:0D5`,
  '0001010000 ReadWrite ReadWrite': `
    AcceptedEventRelation AsyncApexJob:707 AuthConfig:07T CaseHistory2:02D CaseStatus Community:09a ContentFolderItem ContentFolderLink:07v ContentHubRepository:0XC
    ContractStatus CronJobDetail:08a CronTrigger:08e DeclinedEventRelation FeedPollChoice:09A FeedRevision:08U FieldSecurityClassification KnowledgeableUser:0in
    KnowledgeArticleVersionHistory:0DP KnowledgeArticleViewStat:0GA KnowledgeArticleVoteStat:085 LeadStatus:01J MatchingRule:0JD MatchingRuleItem:0JE
    MsgChannelAvailability:1Lp OpportunityStage:01J OrderStatus PartnerRole ProductServiceCampaignItemStatus ProductServiceCampaignStatus SamlSsoConfig:0LE
    ServiceAppointmentStatus ServiceReportLayout:0SL ShiftStatus SolutionStatus TaskPriority TaskStatus UiFormulaCriterion:0Gp UiFormulaRule:09t UndecidedEventRelation
    UserPermissionAccess:0up UserRecordAccess UserSharedFeature:2US WorkOrderLineItemStatus WorkOrderStatus WorkStepStatus`,
  '0001000111 ReadWrite ReadWrite': `
    ActivityFieldHistory:2fp ApexTypeImplementor:0kt AppDefinition:06m AppTabMember:06o AuraDefinitionBundleInfo:0ab AuraDefinitionInfo:0ad ColorDefinition:05k
    DataType:4dt EmbeddedServiceDetail:0Lq EmbeddedServiceLabel:0Uu EntityParticle:0Nv EventBusSubscriber:0Cd ExpressionSetView:0pz FlowDefinitionView:3dd
    FlowTestView:4YB FlowVariableView:3ad FlowVersionView:3vd FormulaFunction:0Kn FormulaFunctionAllowedType:0fE FormulaFunctionCategory:0Kh IconDefinition:09k
    OwnerChangeOptionInfo:0Cy PicklistValueInfo:4pv PlatformEventUsageMetric:8Kk Publisher:4pb RelatedListColumnDefinition:0rc RelatedListDefinition:0rl
    RelationshipDomain:0Jv RelationshipInfo:0Ju SiteDetail:0GV UserEntityAccess:07u UserFieldAccess:4fp`,
  '0001000111 ControlledByParent ControlledByParent': `
    AssetAttribute:0oV`,
  '0001000110 ReadWrite ReadWrite': `
    ApexPageInfo:4ve DataStatistics:05a FlexQueueItem:06i OutgoingEmail:0Q1 RecordActionHistory:0Ub SearchLayout:4co UserSetupEntityAccess:0g2`,
  '0001000110 ControlledByParent ControlledByParent': `
    OutgoingEmailRelation:0Q3`,
  '0001000001 ReadWrite ReadWrite': `
    ApiEvent:07t BulkApiResultEventStore:0hJ FileEventStore:0wg IdentityProviderEventStore:0k8 IdentityVerificationEvent:0Jx LightningUriEvent:0bh ListViewEvent:0X8
    LoginAsEvent:0VX LoginEvent:1HB LogoutEvent:06M PermissionSetEventStore:0f9 ReportEvent:0Qu UriEvent:0Uw`,
  '0000010111 ReadWrite ReadWrite': `
    EmailStatus:018`,
  '0000010101 ReadWrite ReadWrite': `
    FeedLike:0I0 FeedSignal:0QJ`,
  '0000010000 ReadWrite ReadWrite': `
    ActivityHistory AggregateResult CombinedAttachment FeedTrackedChange:0D6 FolderedContentDocument LookedUpFromActivity Name NoteAndAttachment OpenActivity
    ProcessInstanceHistory QuoteTemplateRichTextData:0QR`,
  '0000010000 Private Private': `
    AttachedContentDocument OwnedContentDocument`,
  '0000000100 ReadWrite ReadWrite': `
    ApiAnomalyEvent:0j5 ApiEventStream:0QI BulkApiResultEvent:0hx ConcurLongRunApexErrEvent:1QR CredentialStuffingEvent:0fi FileEvent:0vI FlowAppvlProcCmplEvent:1Tn
    FlowDebugRefreshEvent:8ko FlowExecutionErrorEvent:0eC FlowOrchestrationEvent:0jo FlowOrchestrationWorkItemEvent:8kp GuestUserAnomalyEvent:18y
    LightningUriEventStream:0bi ListViewEventStream:0XG LoginAsEventStream:0VY LoginEventStream:0Ll McpTaskProgressEvent:1ly MsgSessStatusChangedEvent:1JJ
    PermissionSetEvent:0f3 ReportAnomalyEvent:0Yv ReportEventStream:0Ol SecurityDefenseActionEvent:9ne SessionHijackingEvent:0Zh SourceChangeNotification:0Xv
    UriEventStream:0Ux`,
};

const words = (text: string): string[] => text.trim().split(/\s+/);

export const STANDARD_ENTITIES: ReadonlyMap<string, StandardEntity> = new Map(Object.entries(ROWS).flatMap(([shared, rows]) => {
  const [flags, internal, external] = shared.split(' ') as [string, string, string];
  return words(rows).map((row) => {
    const [name, keyPrefix = null] = row.split(':') as [string, string?];
    return [name, { flags, models: [internal, external], keyPrefix }] as const;
  });
}));

export const ONLY_IN_SYSTEM_MODE: ReadonlySet<string> = new Set(words(`
  AIDataDefinition AIError AIInsightReasonMLModelFactor AIMetric AIModel AIModelDefinition AIModelGraph AIPredictionDefinition AIState ActivityRecurrence2
  ActivityRecurrence2Exception ActivityRecurrence2ExceptionShare ActivityRecurrence2Share AgentAuthLinkCompleteEvent AgentHealthAlertEvent AiJobRunItem AiJobRunItemShare
  AiJobRunStatusEvent BackgroundOpOutcomeEvent BackgroundOpStatusEvent ChatterConversation ChatterConversationMember ChatterMessage CollabDocumentMetric
  CollabDocumentMetricRecord CollabTemplateMetric CollabTemplateMetricChangeEvent CollabTemplateMetricRecord CollabUserEngagementMetric CollabUserEngmtRecordLink
  ContentDocumentListViewMapping ContentHubItem ContentHubRepository DataAssetUsageTrackingInfo DirectMessage DirectMessageFeed DirectMessageMember EmailContent
  EmailContentFeed EngagementEvent ExperienceDiagnosticEvent FieldServiceMobileExtension FileBasedDataImport FileBasedDataImportShare FlowAppvlProcCmplEvent
  KnowledgeArticle KnowledgeArticleVersionHistory KnowledgeArticleViewStat KnowledgeArticleVoteStat MLMigration MLPipelineEvent McpTaskProgressEvent OrgDeleteRequest
  OrgDeleteRequestShare S2XEventMap SearchActivity SecurityDefenseActionEventStore TenantScrAIPrmptInjection TenantScrIstgnContainment TenantScrIstgnRmdnPlan
  TenantScrIstgnRmdnPlanItem TenantSecret TenantSecurityAIGtwyUsage TenantSecurityAlertRuleSelectedTenant TenantSecurityAnomaly TenantSecurityApiAnomaly
  TenantSecurityCertificate TenantSecurityClientApp TenantSecurityConfigAgent TenantSecurityConnectedApp TenantSecurityCredentialStuffing TenantSecurityCustomMetricDetail
  TenantSecurityCustomMetricSetup TenantSecurityCustomMetricStat TenantSecurityEncryptedField TenantSecurityEncryptionPolicy TenantSecurityFeature
  TenantSecurityFieldClsfn TenantSecurityFinding TenantSecurityGuestUserAnomaly TenantSecurityHealthCheckBaselineTrend TenantSecurityHealthCheckDetail
  TenantSecurityHealthCheckTrend TenantSecurityImpactedInst TenantSecurityInvestigation TenantSecurityIstgnFinding TenantSecurityIstgnTmlnEntry TenantSecurityLicense
  TenantSecurityLogin TenantSecurityLoginIpRangeTrend TenantSecurityMcpServer TenantSecurityMetricDetail TenantSecurityMetricDetailLink TenantSecurityMobilePolicyTrend
  TenantSecurityMonitorMetric TenantSecurityNotification TenantSecurityNotificationRule TenantSecurityPackage TenantSecurityPolicy TenantSecurityPolicyChange
  TenantSecurityPolicyChangeLog TenantSecurityPolicyDeployment TenantSecurityPolicySelectedTenant TenantSecurityReportAnomaly TenantSecurityRiskSpec
  TenantSecuritySessionHijacking TenantSecurityTenantChangeLog TenantSecurityTenantInfo TenantSecurityTmlnEntry TenantSecurityTransactionPolicyTrend
  TenantSecurityTrigTransactionSecurityPol TenantSecurityTrustedIpRangeTrend TenantSecurityUserActivity TenantSecurityUserPerm TenantUsageTypeMultiplierDef TwoFactorInfo
  TwoFactorMethodsInfo TwoFactorTempCode WorkForecastDemogRun WorkForecastRun WorkForecastRunShare`));

export const ONLY_BY_NAME: ReadonlySet<string> = new Set(words(`
  ApprovalSubmissionDetailHistory DynamicDataCaptureFeed DynamicDataCaptureHistory DynamicDataCaptureShare LegalEntityFeed LegalEntityHistory RefundLinePaymentHistory
  ShiftAllocationRequestHistory`));

export const TIED_BY_LABEL: readonly string[] = words(`
  ActivityHistory DevopsActivityLog Calendar CalendarView CaseHistory CaseHistory2 DandBCompany DatacloudDandBCompany FlowVersionView FlowRecordVersion CollaborationGroup
  Group CollaborationGroupMember GroupMember PrivacyRTBFRequest PrivacyRTBFRequestFeed Site SiteFeed RecordTypeLocalization ReportLocalization
  CustomReportTypeLocalization DashboardLocalization DashboardComponentLocalization TopicLocalization StampLocalization ChatterExtensionLocalization PromptLocalization
  PromptVersionLocalization WorkCapacityLimitHistory WorkCapacityLimitFeed`);

export const LABELS_THE_SCHEMA_LACKS: Readonly<Record<string, readonly [label: string, plural: string]>> = {
  ActivityRecurrence2: ['ActivityRecurrence2', 'ActivityRecurrence2s'],
  ActivityRecurrence2Exception: ['ActivityRecurrence2Exception', 'ActivityRecurrence2Exceptions'],
  ActivityRecurrence2ExceptionShare: ['ActivityRecurrence2Exception Share', 'ActivityRecurrence2Exception Share'],
  ActivityRecurrence2Share: ['ActivityRecurrence2 Share', 'ActivityRecurrence2 Share'],
  AgentAuthLinkCompleteEvent: ['Agent Auth Link Complete Event', 'Agent Auth Link Complete Events'],
  AgentHealthAlertEvent: ['Agent Health Alert Event', 'Agent Health Alert Events'],
  AIDataDefinition: ['Data Definition', 'Data Definitions'],
  AIError: ['AI Error', 'AI Error'],
  AIInsightReasonMLModelFactor: ['AIInsightReasonMLModelFactor', 'AIInsightReasonMLModelFactors'],
  AiJobRunItem: ['AI Job Run Item', 'AI Job Run Items'],
  AiJobRunItemShare: ['AI Job Run Item Share', 'AI Job Run Item Share'],
  AiJobRunStatusEvent: ['AI Job Run Status Event', 'AI Job Run Status Events'],
  AIMetric: ['AI Live Model Metric', 'AI Live Model Metrics'],
  AIModel: ['AI Model', 'AI Models'],
  AIModelDefinition: ['AI Model Definition', 'AI Model Definitions'],
  AIModelGraph: ['AI Model Graph', 'AI Model Graphs'],
  AIPredictionDefinition: ['AI Prediction Definition', 'AI Prediction Definitions'],
  AIState: ['AI State', 'AI States'],
  BackgroundOpOutcomeEvent: ['Background Operation Outcome Event', 'Background Operation Outcome Events'],
  BackgroundOpStatusEvent: ['Background Operation Status Event', 'Background Operation Status Events'],
  CategoryNodeLocalization: ['Category Node Localization', 'Category Node Localization'],
  ChatterConversation: ['Chatter Conversation', 'Chatter Conversations'],
  ChatterConversationMember: ['Chatter Conversation Member', 'Chatter Conversation Members'],
  ChatterExtensionLocalization: ['Translation', 'Translation'],
  ChatterMessage: ['Chatter Message', 'Chatter Messages'],
  CollabDocumentMetric: ['Collaboration Document Metric', 'Collaboration Document Metrics'],
  CollabDocumentMetricRecord: ['Collaboration Document Metric Record', 'Collaboration Document Metric Records'],
  CollabTemplateMetric: ['Collaboration Template Metric', 'Collaboration Template Metrics'],
  CollabTemplateMetricChangeEvent: ['Collaboration Template Metric Change Event', 'Collaboration Template Metric Change Event'],
  CollabTemplateMetricRecord: ['Collaboration Template Metric Record', 'Collaboration Template Metric Records'],
  CollabUserEngagementMetric: ['Collaboration User Engagement Metric', 'Collaboration User Engagement Metrics'],
  CollabUserEngmtRecordLink: ['Collaboration User Engagement Record', 'Collaboration User Engagement Records'],
  ContentDocumentListViewMapping: ['Quip Document from List View', 'Quip Documents from List View'],
  ContentHubItem: ['Files Connect item', 'Files Connect items'],
  ContentHubRepository: ['Files Connect repository', 'Files Connect repositories'],
  CustomReportTypeLocalization: ['Translation', 'Translation'],
  DashboardComponentLocalization: ['Translation', 'Translation'],
  DashboardLocalization: ['Translation', 'Translation'],
  DataAssetUsageTrackingInfo: ['Data Asset Usage Tracking Info', 'Data Asset Usage Tracking Info'],
  DirectMessage: ['Direct Message', 'Direct Messages'],
  DirectMessageFeed: ['Direct Message Feed', 'Direct Message Feed'],
  DirectMessageMember: ['Direct Message Member', 'Direct Message Members'],
  EmailContent: ['Email Content', 'Email Content'],
  EmailContentFeed: ['Email Content Feed', 'Email Content Feed'],
  EngagementEvent: ['Engagement Event', 'Engagement Events'],
  ExperienceDiagnosticEvent: ['Experience Diagnostic Event', 'Experience Diagnostic Events'],
  FieldServiceMobileExtension: ['Field Service Mobile Extension', 'Field Service Mobile Extensions'],
  FileBasedDataImport: ['File Based Data Import', 'File Based Data Import'],
  FileBasedDataImportShare: ['File Based Data Import Share', 'File Based Data Import Share'],
  FlowAppvlProcCmplEvent: ['Flow Approval Process Completed Event', 'Flow Approval Process Completed Events'],
  KnowledgeArticle: ['Knowledge Article', 'Knowledge Articles'],
  KnowledgeArticleVersionHistory: ['Article Version History', 'Article Version History'],
  KnowledgeArticleViewStat: ['Article View Statistics', 'Article View Statistics'],
  KnowledgeArticleVoteStat: ['Article Vote Statistics', 'Article Vote Statistics'],
  McpTaskProgressEvent: ['MCP Task Progress Event', 'MCP Task Progress Events'],
  MLMigration: ['ML Migration', 'ML Migrations'],
  MLPipelineEvent: ['MLPipelineEvent', 'MLPipelineEvents'],
  OrgDeleteRequest: ['Org Delete Request', 'Org Delete Requests'],
  OrgDeleteRequestShare: ['Org Delete Request Share', 'Org Delete Request Share'],
  PromptLocalization: ['Translation', 'Translation'],
  PromptVersionLocalization: ['Translation', 'Translation'],
  RecordTypeLocalization: ['Translation', 'Translation'],
  ReportLocalization: ['Translation', 'Translation'],
  S2XEventMap: ['S2XEventMap', 'S2XEventMaps'],
  ScontrolLocalization: ['Scontrol Localization', 'Scontrol Localization'],
  SearchActivity: ['Knowledge Search Activity', 'Knowledge Search Activities'],
  SecurityDefenseActionEventStore: ['Security Defense Action Event Store', 'Security Defense Action Event Stores'],
  StampLocalization: ['Translation', 'Translation'],
  TenantScrAIPrmptInjection: ['Security Center AI Prompt Injection', 'Security Center AI Prompt Injection'],
  TenantScrIstgnContainment: ['Security Center Investigation Containment Action', 'Security Center Investigation Containment Actions'],
  TenantScrIstgnRmdnPlan: ['Security Center Investigation Remediation Plan', 'Security Center Investigation Remediation Plans'],
  TenantScrIstgnRmdnPlanItem: ['Security Center Investigation Remediation Plan Item', 'Security Center Investigation Remediation Plan Items'],
  TenantSecret: ['Tenant Secret', 'Tenant Secret'],
  TenantSecurityAIGtwyUsage: ['Security Center AI Gateway Usage', 'Security Center AI Gateway Usage'],
  TenantSecurityAlertRuleSelectedTenant: ['Security Center Alert Rule Selected Tenant', 'Security Center Alert Rule Selected Tenants'],
  TenantSecurityAnomaly: ['Security Center Anomaly', 'Security Center Anomalies'],
  TenantSecurityApiAnomaly: ['Security Center API Anomaly', 'Security Center API Anomalies'],
  TenantSecurityCertificate: ['Security Center Certificate', 'Security Center Certificates'],
  TenantSecurityClientApp: ['Security Center Client App', 'Security Center Client Apps'],
  TenantSecurityConfigAgent: ['Security Center Configured Agent', 'Security Center Configured Agents'],
  TenantSecurityConnectedApp: ['Security Center Connected App', 'Security Center Connected Apps'],
  TenantSecurityCredentialStuffing: ['Security Center Credential Stuffing', 'Security Center Credential Stuffings'],
  TenantSecurityCustomMetricDetail: ['Security Center Custom Metric Detail', 'Security Center Custom Metric Details'],
  TenantSecurityCustomMetricSetup: ['Security Center Custom Metric Setup', 'Security Center Custom Metric Setup'],
  TenantSecurityCustomMetricStat: ['Security Center Custom Metric Statistic', 'Security Center Custom Metric Statistics'],
  TenantSecurityEncryptedField: ['Security Center Encrypted Field', 'Security Center Encrypted Fields'],
  TenantSecurityEncryptionPolicy: ['Security Center Encryption Policy', 'Security Center Encryption Policies'],
  TenantSecurityFeature: ['Tenant Security Feature', 'Tenant Security Features'],
  TenantSecurityFieldClsfn: ['Security Center Field Classification', 'Security Center Field Classifications'],
  TenantSecurityFinding: ['Security Center Finding', 'Security Center Findings'],
  TenantSecurityGuestUserAnomaly: ['Security Center Guest User Anomaly', 'Security Center Guest User Anomalies'],
  TenantSecurityHealthCheckBaselineTrend: ['Security Center Health Check Baseline Trend', 'Security Center Health Check Baseline Trends'],
  TenantSecurityHealthCheckDetail: ['Security Center Health Check Detail', 'Security Center Health Check Details'],
  TenantSecurityHealthCheckTrend: ['Tenant Security Health Check Trend', 'Tenant Security Health Check Trends'],
  TenantSecurityImpactedInst: ['Security Center Impacted Instance', 'Security Center Impacted Instances'],
  TenantSecurityInvestigation: ['Security Center Investigation', 'Security Center Investigations'],
  TenantSecurityIstgnFinding: ['Security Center Investigation Finding', 'Security Center Investigation Findings'],
  TenantSecurityIstgnTmlnEntry: ['Security Investigation Timeline Entry', 'Security Investigation Timeline Entries'],
  TenantSecurityLicense: ['Security Center License', 'Security Center Licenses'],
  TenantSecurityLogin: ['Tenant Security Login', 'Tenant Security Logins'],
  TenantSecurityLoginIpRangeTrend: ['Security Center Login IP Range Trend', 'Security Center Login IP Range Trends'],
  TenantSecurityMcpServer: ['Security Center MCP Server', 'Security Center MCP Servers'],
  TenantSecurityMetricDetail: ['Tenant Security Metric Detail', 'Tenant Security Metric Details'],
  TenantSecurityMetricDetailLink: ['Security Center Metric Detail Link', 'Security Center Metric Detail Links'],
  TenantSecurityMobilePolicyTrend: ['Security Center Mobile Policy Trend', 'Security Center Mobile Policy Trends'],
  TenantSecurityMonitorMetric: ['Tenant Security Monitor Metric', 'Tenant Security Monitor Metrics'],
  TenantSecurityNotification: ['Security Center Notification', 'Security Center Notifications'],
  TenantSecurityNotificationRule: ['Security Center Notification Rule', 'Security Center Notification Rules'],
  TenantSecurityPackage: ['Tenant Security Package', 'Tenant Security Packages'],
  TenantSecurityPolicy: ['Security Center Policy', 'Security Center Policies'],
  TenantSecurityPolicyChange: ['Security Center Policy Change', 'Security Center Policy Changes'],
  TenantSecurityPolicyChangeLog: ['Security Center Policy Change Log', 'Security Center Policy Change Logs'],
  TenantSecurityPolicyDeployment: ['Security Center Policy Deployment', 'Security Center Policy Deployments'],
  TenantSecurityPolicySelectedTenant: ['Security Center Policy Selected Tenant', 'Security Center Policy Selected Tenants'],
  TenantSecurityReportAnomaly: ['Security Center Report Anomaly', 'Security Center Report Anomalies'],
  TenantSecurityRiskSpec: ['Security Center Tenant Security Risk Specification', 'Security Center Tenant Security Risk Specifications'],
  TenantSecuritySessionHijacking: ['Security Center Session Hijacking', 'Security Center Session Hijackings'],
  TenantSecurityTenantChangeLog: ['Security Center Tenant Change Log', 'Security Center Tenant Change Logs'],
  TenantSecurityTenantInfo: ['Security Center Tenant Information', 'Security Center Tenant Informations'],
  TenantSecurityTmlnEntry: ['Security Center Timeline Entry', 'Security Center Timeline Entries'],
  TenantSecurityTransactionPolicyTrend: ['Security Center Transaction Policy Trend', 'Security Center Transaction Policy Trends'],
  TenantSecurityTrigTransactionSecurityPol: ['Security Center Triggered Transaction Security Policy', 'Security Center Triggered Transaction Security Policies'],
  TenantSecurityTrustedIpRangeTrend: ['Security Center Trusted IP Range Trend', 'Security Center Trusted IP Range Trends'],
  TenantSecurityUserActivity: ['Security Center User Activity', 'Security Center User Activities'],
  TenantSecurityUserPerm: ['Tenant Security User Perm', 'Tenant Security User Perms'],
  TenantUsageTypeMultiplierDef: ['Tenant Usage Type Multiplier Definition', 'Tenant Usage Type Multiplier Definitions'],
  TopicLocalization: ['Translation', 'Translation'],
  TwoFactorInfo: ['Two Factor Info', 'Two Factor Infos'],
  TwoFactorMethodsInfo: ['Two Factor Registration', 'Two Factor Registration'],
  TwoFactorTempCode: ['Temporary Verification Code', 'Temporary Verification Codes'],
  WebLinkLocalization: ['Custom Link Localization', 'Custom Link Localization'],
  WorkForecastDemogRun: ['Work Forecast Run Segment', 'Work Forecast Run Segments'],
  WorkForecastRun: ['Intelligent Forecast', 'Intelligent Forecasts'],
  WorkForecastRunShare: ['Intelligent Forecast Share', 'Intelligent Forecast Share'],
};
