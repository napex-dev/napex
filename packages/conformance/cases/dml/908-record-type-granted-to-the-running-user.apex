// A permission set that grants a record type, assigned to the running user in one transaction: what the next one offers and gives, and what is left once the assignment is gone (Sb_RtBare__c, permission set Sb_RecordTypeGrant).
insert new PermissionSetAssignment(AssigneeId = UserInfo.getUserId(), PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_RecordTypeGrant'].Id);
// next transaction
for (Schema.RecordTypeInfo i : Sb_RtBare__c.SObjectType.getDescribe().getRecordTypeInfos()) System.debug(i.getDeveloperName() + ' available ' + i.isAvailable() + ' default ' + i.isDefaultRecordTypeMapping());
Sb_RtBare__c r = new Sb_RtBare__c(Name = 'sbrtgrant');
insert r;
System.debug('inserted ' + [SELECT RecordType.DeveloperName FROM Sb_RtBare__c WHERE Id = :r.Id].RecordType?.DeveloperName);
delete r;
// next transaction
delete [SELECT Id FROM PermissionSetAssignment WHERE AssigneeId = :UserInfo.getUserId() AND PermissionSet.Name = 'Sb_RecordTypeGrant'];
