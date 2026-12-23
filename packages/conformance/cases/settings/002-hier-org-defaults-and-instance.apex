insert new Sb_Hier__c(SetupOwnerId = UserInfo.getOrganizationId(), Note__c = 'org', Count__c = 7);
Sb_Hier__c d = Sb_Hier__c.getOrgDefaults();
System.debug('defaults: ' + d.Note__c + ':' + d.Count__c + ':' + (d.Id != null) + ':' + (d.SetupOwnerId == UserInfo.getOrganizationId()));
Sb_Hier__c i = Sb_Hier__c.getInstance();
System.debug('instance: ' + i.Note__c + ':' + i.Count__c);
System.debug('byUser: ' + Sb_Hier__c.getInstance(UserInfo.getUserId()).Note__c);
System.debug('byOrgId: ' + Sb_Hier__c.getInstance(UserInfo.getOrganizationId()).Note__c);
System.debug('valuesOrg: ' + Sb_Hier__c.getValues(UserInfo.getOrganizationId()).Note__c);
System.debug('valuesUser: ' + Sb_Hier__c.getValues(UserInfo.getUserId()));
// Each call hands out a copy
Sb_Hier__c a = Sb_Hier__c.getOrgDefaults();
a.Note__c = 'changed';
System.debug('copy: ' + Sb_Hier__c.getOrgDefaults().Note__c);
delete [SELECT Id FROM Sb_Hier__c];
System.debug('after delete: ' + Sb_Hier__c.getOrgDefaults().Note__c);
