List<String> out = new List<String>();
for (String name : new List<String>{ 'Account', 'Contact', 'Task', 'User', 'Sb_Parent__c', 'Sb_Setting__mdt', 'Sb_Hier__c', 'Sb_Event__e', 'AccountHistory', 'AccountShare', 'ContentVersion', 'RecordType', 'CronTrigger', 'AsyncApexJob' }) {
    Schema.SObjectType t = Schema.getGlobalDescribe().get(name);
    if (t == null) { out.add(name + ' missing'); continue; }
    Schema.DescribeSObjectResult d = t.getDescribe();
    out.add(name + ' queryable ' + d.isQueryable() + ' updateable ' + d.isUpdateable() + ' createable ' + d.isCreateable() + ' deletable ' + d.isDeletable() + ' accessible ' + d.isAccessible() + ' searchable ' + d.isSearchable() + ' deprecatedAndHidden ' + d.isDeprecatedAndHidden() + ' custom ' + d.isCustom() + ' customSetting ' + d.isCustomSetting() + ' undeletable ' + d.isUndeletable() + ' mergeable ' + d.isMergeable());
}
for (String f : new List<String>{ 'Id', 'Name', 'Description', 'BillingAddress', 'BillingCity', 'CreatedDate', 'OwnerId', 'IsDeleted', 'AnnualRevenue', 'Type' }) {
    Schema.SObjectField tok = Account.SObjectType.getDescribe().fields.getMap().get(f);
    if (tok == null) { out.add('Account.' + f + ' not in map'); continue; }
    Schema.DescribeFieldResult d = tok.getDescribe();
    out.add('Account.' + f + ' accessible ' + d.isAccessible() + ' filterable ' + d.isFilterable() + ' sortable ' + d.isSortable() + ' groupable ' + d.isGroupable() + ' updateable ' + d.isUpdateable() + ' createable ' + d.isCreateable() + ' nillable ' + d.isNillable());
}
for (String f : new List<String>{ 'Hidden__c', 'Score__c', 'Children__c', 'Shape__c' }) {
    Schema.SObjectField tok = Sb_Parent__c.SObjectType.getDescribe().fields.getMap().get(f);
    if (tok == null) { out.add('Sb_Parent__c.' + f + ' not in map'); continue; }
    Schema.DescribeFieldResult d = tok.getDescribe();
    out.add('Sb_Parent__c.' + f + ' accessible ' + d.isAccessible() + ' filterable ' + d.isFilterable() + ' updateable ' + d.isUpdateable() + ' calculated ' + d.isCalculated());
}
Integer queryable = 0;
Integer total = 0;
for (Schema.SObjectType t : Schema.getGlobalDescribe().values()) {
    total++;
    if (t.getDescribe().isQueryable()) queryable++;
}
out.add('global queryable more than half ' + (queryable * 2 > total));
for (String s : out) System.debug(s);
