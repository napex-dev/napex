// DescribeFieldResult.permissionable and isPermissionable(): whether a field takes field-level security. Standard and custom fields, required ones, master-detail, roll-up and system fields.
List<SObjectField> fields = new List<SObjectField>{
    Account.Id, Account.Name, Account.Industry, Account.OwnerId, Account.CreatedDate, Sb_Parent__c.RecordTypeId,
    Contact.LastName, Contact.FirstName, Contact.Name, Contact.Email, Contact.AccountId, Contact.MailingStreet,
    Opportunity.Amount, Opportunity.StageName, Opportunity.Probability, Opportunity.IsPrivate, Campaign.IsActive, Campaign.NumberOfLeads,
    Sb_Parent__c.Name, Sb_Parent__c.Tier__c, Sb_Parent__c.Score__c, Sb_Parent__c.Active__c, Sb_Parent__c.Children__c,
    Sb_Child__c.Parent__c, Sb_Child__c.Name, Sb_Rule__c.Req__c, Sb_Rule__c.ReqPick__c
};
for (SObjectField f : fields) {
    DescribeFieldResult d = f.getDescribe();
    System.debug(d.getName() + ' ' + d.isPermissionable() + ' ' + d.permissionable);
}
