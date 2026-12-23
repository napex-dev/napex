// DescribeFieldResult.getLength for the types of field a rollup writes to (dlrs abbreviates a concatenation to the field's length).
Map<String, Schema.SObjectField> parentFields = Schema.SObjectType.Sb_Parent__c.fields.getMap();
Map<String, Schema.SObjectField> changedFields = Schema.SObjectType.Sb_Changed__c.fields.getMap();
List<Schema.SObjectField> probes = new List<Schema.SObjectField>{
    Sb_Changed__c.Multi__c,
    Sb_Changed__c.Pick__c,
    Sb_Parent__c.Ext__c,
    Sb_Parent__c.Score__c,
    Sb_Parent__c.Active__c,
    Account.Industry,
    Account.Description,
    Account.Phone,
    Account.Website,
    Account.NumberOfEmployees,
    Account.AnnualRevenue,
    Account.CreatedDate,
    Contact.Email,
    Contact.Birthdate,
    Contact.AccountId,
    Contact.Name
};
for (Schema.SObjectField f : probes) {
    Schema.DescribeFieldResult d = f.getDescribe();
    System.debug(d.getName() + ' ' + d.getType() + ' length ' + d.getLength());
}
