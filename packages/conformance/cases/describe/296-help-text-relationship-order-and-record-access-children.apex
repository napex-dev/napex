// Help texts and relationship orders of standard fields, and the children UserRecordAccess has from custom objects.
System.debug(WorkOrder.PostWorkSummary.getDescribe().getInlineHelpText());
System.debug(AccountContactRole.AccountId.getDescribe().getRelationshipOrder());
System.debug(AccountContactRole.AccountId.getDescribe().isCascadeDelete());
System.debug(AccountShare.AccountId.getDescribe().isCascadeDelete());
System.debug(Account.OwnerId.getDescribe().getRelationshipOrder());
List<String> found = new List<String>();
for (Schema.ChildRelationship c : UserRecordAccess.SObjectType.getDescribe().getChildRelationships()) {
    String child = String.valueOf(c.getChildSObject());
    if (new Set<String>{ 'Sb_Parent__c', 'Sb_Child__c', 'Sb_Hier__c', 'Sb_List__c', 'Sb_Event__e' }.contains(child)) found.add(child + '.' + c.getField() + ':' + c.getRelationshipName());
}
found.sort();
for (String line : found) System.debug(line);
