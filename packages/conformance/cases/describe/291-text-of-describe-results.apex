// A describe result prints what its getters give, by System.debug, String.valueOf, concatenation and toString.
System.debug(Account.SObjectType.getDescribe());
System.debug(String.valueOf(Sb_Child__c.SObjectType.getDescribe()));
System.debug('' + Account.Name.getDescribe());
System.debug(Sb_Child__c.Parent__c.getDescribe().toString());
System.debug(Sb_Formula__c.Price__c.getDescribe());
System.debug(Account.Industry.getDescribe().getPicklistValues()[0]);
System.debug(Account.SObjectType.getDescribe().getRecordTypeInfos());
System.debug(Sb_Child__c.SObjectType.getDescribe().getRecordTypeInfos()[0]);
for (Schema.ChildRelationship c : Sb_Parent__c.SObjectType.getDescribe().getChildRelationships()) {
    if (String.valueOf(c.getChildSObject()) == 'Sb_Child__c') System.debug(c);
}
System.debug(Account.SObjectType.getDescribe().fields);
System.debug(Account.SObjectType.getDescribe().fieldSets);
System.debug(new List<Object>{ Account.SObjectType, Account.Name });
System.debug(Schema.SObjectType.Account.fields.Name.getSObjectField());
System.debug(Sb_Pick__c.Picked__c.getDescribe().getFilteredLookupInfo());
