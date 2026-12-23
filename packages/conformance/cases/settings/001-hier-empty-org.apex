Sb_Hier__c d = Sb_Hier__c.getOrgDefaults();
System.debug('defaults: ' + (d == null) + ':' + d.Id + ':' + d.Note__c + ':' + d.Count__c + ':' + d.SetupOwnerId);
Sb_Hier__c i = Sb_Hier__c.getInstance();
System.debug('instance: ' + (i == null) + ':' + i.Id + ':' + i.Note__c + ':' + (i.SetupOwnerId == UserInfo.getUserId()));
Sb_Hier__c byUser = Sb_Hier__c.getInstance(UserInfo.getUserId());
System.debug('byUser: ' + (byUser == null) + ':' + byUser.Id + ':' + byUser.Note__c);
System.debug('values user: ' + Sb_Hier__c.getValues(UserInfo.getUserId()));
System.debug('values org: ' + Sb_Hier__c.getValues(UserInfo.getOrganizationId()));
System.debug('defaults twice same: ' + (Sb_Hier__c.getOrgDefaults() === Sb_Hier__c.getOrgDefaults()));
