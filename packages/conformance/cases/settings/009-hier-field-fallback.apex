insert new Sb_Hier__c(SetupOwnerId = UserInfo.getOrganizationId(), Note__c = 'org', Count__c = 7);
insert new Sb_Hier__c(SetupOwnerId = UserInfo.getUserId(), Count__c = 1);
Sb_Hier__c i = Sb_Hier__c.getInstance();
System.debug('instance: ' + i.Note__c + ':' + i.Count__c);
delete [SELECT Id FROM Sb_Hier__c];
