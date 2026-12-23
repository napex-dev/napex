Sb_Hier__c s = new Sb_Hier__c(SetupOwnerId = UserInfo.getOrganizationId(), Note__c = 'one');
insert s;
System.debug(Sb_Hier__c.getOrgDefaults().Note__c);
s.Note__c = 'two';
update s;
System.debug(Sb_Hier__c.getOrgDefaults().Note__c);
delete s;
System.debug(Sb_Hier__c.getOrgDefaults().Note__c + ':' + Sb_Hier__c.getOrgDefaults().Id);
