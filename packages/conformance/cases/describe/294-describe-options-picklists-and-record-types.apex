// Describe options, names that are no object, picklists without labels and the record types of kinds that have none.
System.debug(Account.SObjectType.getDescribe().getSObjectDescribeOption());
System.debug(Account.SObjectType.getDescribe(SObjectDescribeOptions.FULL).getSObjectDescribeOption());
System.debug(Account.SObjectType.getDescribe(SObjectDescribeOptions.DEFAULT).sobjectDescribeOption);
try { Account.SObjectType.getDescribe(null); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { Schema.describeSObjects(new List<String>{ ' Account ' }); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
for (Schema.PicklistEntry p : PermissionSet.Type.getDescribe().getPicklistValues()) { System.debug(p.getValue() + ' ' + p.getLabel() + ' ' + p.isActive() + p.isDefaultValue()); }
System.debug(JSON.serialize(PermissionSet.Type.getDescribe().getPicklistValues()[0]));
System.debug(JSON.serialize(Account.Industry.getDescribe().getPicklistValues()[0]));
System.debug(Sb_Event__e.SObjectType.getDescribe().getRecordTypeInfos().size() + Sb_Entity__mdt.SObjectType.getDescribe().getRecordTypeInfosByName().size());
Schema.RecordTypeInfo master = Sb_Child__c.SObjectType.getDescribe().getRecordTypeInfos()[0];
System.debug(master == Sb_Child__c.SObjectType.getDescribe().getRecordTypeInfos()[0]);
System.debug(master == Sb_Parent__c.SObjectType.getDescribe().getRecordTypeInfos()[0]);
System.debug(JSON.serialize(master));
for (Schema.ChildRelationship c : Sb_Parent__c.SObjectType.getDescribe().getChildRelationships()) {
    if (String.valueOf(c.getChildSObject()) == 'Sb_Child__c') System.debug(JSON.serialize(c) + String.valueOf(c.getJunctionIdListNames()) + c.getJunctionReferenceTo());
}
