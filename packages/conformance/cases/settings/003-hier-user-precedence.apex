insert new Sb_Hier__c(SetupOwnerId = UserInfo.getOrganizationId(), Note__c = 'org', Count__c = 7);
insert new Sb_Hier__c(SetupOwnerId = UserInfo.getUserId(), Note__c = 'user');
Sb_Hier__c i = Sb_Hier__c.getInstance();
System.debug('instance: ' + i.Note__c + ':' + i.Count__c);
System.debug('defaults: ' + Sb_Hier__c.getOrgDefaults().Note__c + ':' + Sb_Hier__c.getOrgDefaults().Count__c);
System.debug('byUser: ' + Sb_Hier__c.getInstance(UserInfo.getUserId()).Note__c + ':' + Sb_Hier__c.getInstance(UserInfo.getUserId()).Count__c);
System.debug('valuesUser: ' + Sb_Hier__c.getValues(UserInfo.getUserId()).Note__c + ':' + Sb_Hier__c.getValues(UserInfo.getUserId()).Count__c);
System.debug('valuesOrg: ' + Sb_Hier__c.getValues(UserInfo.getOrganizationId()).Note__c);
delete [SELECT Id FROM Sb_Hier__c];
