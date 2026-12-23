Sb_Hier__c d = Sb_Hier__c.getOrgDefaults();
System.debug('before: ' + d.Id + ':' + d.Note__c);
insert new Sb_Hier__c(SetupOwnerId = UserInfo.getOrganizationId(), Note__c = 'org', Count__c = 7);
System.debug('after: ' + Sb_Hier__c.getOrgDefaults().Note__c + ':' + Sb_Hier__c.getInstance().Count__c);
delete [SELECT Id FROM Sb_Hier__c];
