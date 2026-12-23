// Whether a field takes field-level security, as DescribeFieldResult says it (case describe/183).

import { NotImplementedError, type FieldDescribe, type NativeContext, type SObjectDescribe } from '@napex/plugin-api';

/** The standard fields an org describes as permissionable, by standard object, read from the conformance org's describe. */
const STANDARD: Readonly<Record<string, string>> = {
  Account:
    'Type ParentId BillingStreet BillingCity BillingState BillingPostalCode BillingCountry BillingLatitude BillingLongitude BillingGeocodeAccuracy BillingAddress ShippingStreet ShippingCity ShippingState ShippingPostalCode ShippingCountry ShippingLatitude ShippingLongitude ShippingGeocodeAccuracy ShippingAddress Phone Fax AccountNumber Website Sic Industry AnnualRevenue NumberOfEmployees Ownership TickerSymbol Description Rating Site Jigsaw CleanStatus AccountSource DunsNumber Tradestyle NaicsCode NaicsDesc YearStarted SicDesc DandbCompanyId OperatingHoursId',
  AccountContactRole: '',
  Asset:
    'ContactId AccountId Product2Id ProductCode IsCompetitorProduct SerialNumber InstallDate PurchaseDate UsageEndDate LifecycleStartDate LifecycleEndDate Status Price Quantity Description LocationId AssetProvidedById AssetServicedById IsInternal AssetLevel StockKeepingUnit HasLifecycleManagement CurrentMrr CurrentLifecycleEndDate CurrentQuantity CurrentAmount TotalLifecycleAmount',
  Campaign:
    'ParentId Type Status StartDate EndDate ExpectedRevenue BudgetedCost ActualCost ExpectedResponse NumberSent IsActive Description NumberOfLeads NumberOfConvertedLeads NumberOfContacts NumberOfResponses NumberOfOpportunities NumberOfWonOpportunities AmountAllOpportunities AmountWonOpportunities',
  CampaignMember: '',
  Case: 'ContactId AccountId AssetId ParentId SuppliedName SuppliedEmail SuppliedPhone SuppliedCompany Type Reason Origin Subject Priority Description ClosedDate IsEscalated',
  Contact:
    'AccountId OtherStreet OtherCity OtherState OtherPostalCode OtherCountry OtherLatitude OtherLongitude OtherGeocodeAccuracy OtherAddress MailingStreet MailingCity MailingState MailingPostalCode MailingCountry MailingLatitude MailingLongitude MailingGeocodeAccuracy MailingAddress Phone Fax MobilePhone HomePhone OtherPhone AssistantPhone ReportsToId Email Title Department AssistantName LeadSource Birthdate Description Jigsaw CleanStatus',
  Contract:
    'Pricebook2Id OwnerExpirationNotice StartDate EndDate BillingStreet BillingCity BillingState BillingPostalCode BillingCountry BillingLatitude BillingLongitude BillingGeocodeAccuracy BillingAddress ContractTerm CompanySignedId CompanySignedDate CustomerSignedId CustomerSignedTitle CustomerSignedDate SpecialTerms ActivatedById ActivatedDate Description',
  Event: 'WhoId WhatId Location IsAllDayEvent Description',
  Lead: 'Title Street City State PostalCode Country Latitude Longitude GeocodeAccuracy Address Phone MobilePhone Fax Email Website Description LeadSource Industry Rating AnnualRevenue NumberOfEmployees Jigsaw CleanStatus CompanyDunsNumber DandbCompanyId',
  Opportunity: 'AccountId IsPrivate Description Amount Probability ExpectedRevenue TotalOpportunityQuantity Type NextStep LeadSource CampaignId',
  OpportunityContactRole: '',
  OpportunityLineItem: 'ProductCode TotalPrice ListPrice ServiceDate Description',
  Order:
    'Description CustomerAuthorizedById CustomerAuthorizedDate CompanyAuthorizedById CompanyAuthorizedDate Type BillingStreet BillingCity BillingState BillingPostalCode BillingCountry BillingLatitude BillingLongitude BillingGeocodeAccuracy BillingAddress ShippingStreet ShippingCity ShippingState ShippingPostalCode ShippingCountry ShippingLatitude ShippingLongitude ShippingGeocodeAccuracy ShippingAddress Name PoDate PoNumber OrderReferenceNumber BillToContactId ShipToContactId ActivatedDate ActivatedById TotalAmount',
  Organization: '',
  Pricebook2: '',
  PricebookEntry: '',
  Product2: 'ProductCode Description Family ExternalDataSourceId ExternalId DisplayUrl QuantityUnitOfMeasure StockKeepingUnit',
  Solution: 'IsPublished IsPublishedInPublicKb SolutionNote',
  Task: 'WhoId WhatId ActivityDate Description',
  User: '',
};

const standardSets = new Map(Object.entries(STANDARD).map(([object, fields]) => [object, new Set(fields.split(' '))]));

/** A custom field takes permissions unless it is a master-detail or required (a checkbox is never required in that sense); a standard one is as the org lists it. */
export function takesFieldPermissions(ctx: NativeContext, d: SObjectDescribe, f: FieldDescribe): boolean {
  if (f.custom || /__[a-z]+$/i.test(f.name)) {
    if (f.autoNumber) throw new NotImplementedError('whether an auto-number field is permissionable', ctx.loc);
    return !f.cascadeDelete && (!!f.nillable || f.type === 'boolean');
  }
  if (/__[a-z]+$/i.test(d.name)) return false;
  const listed = standardSets.get(d.name);
  if (!listed) throw new NotImplementedError(`whether a standard field of ${d.name} is permissionable`, ctx.loc);
  return listed.has(f.name);
}
