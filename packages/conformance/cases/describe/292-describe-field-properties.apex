// Every field property of standard and custom fields of many types.
List<Schema.SObjectField> fields = new List<Schema.SObjectField>{
    Account.Id, Account.Name, Account.OwnerId, Account.Description, Account.BillingAddress, Account.BillingStreet, Account.NumberOfEmployees, Account.AnnualRevenue, Account.LastActivityDate,
    Case.Comments, Case.CaseNumber, User.EmailPreferencesAutoBcc, Opportunity.HasOpenActivity, Account.ParentId, AccountHistory.NewValue, AccountShare.AccountId,
    Sb_Parent__c.Name, Sb_Parent__c.Ext__c, Sb_Parent__c.Children__c, Sb_Parent__c.LastAt__c, Sb_Parent__c.CreatedDate, Sb_Child__c.Parent__c, Sb_Child__c.At__c,
    Sb_Formula__c.Label__c, Sb_Formula__c.Price__c, Sb_Formula__c.Total__c, Sb_Formula__c.Due__c, Sb_Formula__c.IsMine__c,
    Sb_Place__c.Geo__c, Sb_Place__c.Geo__Latitude__s, Sb_UiData__c.Flagged__c, Sb_UiData__c.At__c, Sb_Hist__c.Multi__c, Sb_Hist__c.Long__c, Sb_Hist__c.Area__c, Sb_Hist__c.Money__c,
    Sb_Auto__c.Plain__c, Sb_Hier__c.SetupOwnerId, Sb_Pick__c.Picked__c, Sb_Pick__c.Shaded__c, Sb_Event__e.Note__c, Sb_Event__e.Count__c, Sb_Entity__mdt.Entity__c
};
for (Schema.SObjectField token : fields) {
    Schema.DescribeFieldResult d = token.getDescribe();
    List<Boolean> flags = new List<Boolean>{ d.isFilterable(), d.isSortable(), d.isGroupable(), d.isAggregatable(), d.isSearchPrefilterable(), d.isQueryByDistance(), d.isPermissionable(), d.isDependentPicklist(), d.isDisplayLocationInDecimal(), d.isFormulaTreatNullNumberAsZero(), d.isHighScaleNumber(), d.isHtmlFormatted(), d.isRestrictedDelete(), d.isWriteRequiresMasterRead(), d.isAiPredictionField(), d.isCascadeDelete() };
    String marks = '';
    for (Boolean flag : flags) { marks += flag ? '1' : '0'; }
    System.debug(String.valueOf(d.getSObjectType()) + '.' + d.getName() + ' ' + marks + ' ' + d.getByteLength() + ' ' + d.getLength() + ' ' + d.getSoapType() + ' ' + d.getType() + ' ' + d.getController() + ' ' + d.getMask() + d.getMaskType() + d.getReferenceTargetField() + d.getDataTranslationEnabled() + ' ' + d.getRelationshipName() + ' ' + d.getReferenceTo());
    System.debug(d.getCalculatedFormula());
    System.debug(d.getFilteredLookupInfo());
}
System.debug(Account.Name.getDescribe().aggregatable + ' ' + Account.Name.getDescribe().byteLength + ' ' + Account.Name.getDescribe().controller);
System.debug(Task.Subject.getDescribe().getPicklistValues().size() > 0);
