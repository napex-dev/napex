System.debug('master-detail ' + Sb_Child__c.Parent__c.getDescribe().getRelationshipOrder());
System.debug('owner ' + Account.OwnerId.getDescribe().getRelationshipOrder());
System.debug('name ' + Account.Name.getDescribe().getRelationshipOrder());
System.debug('master-detail is cascade ' + Sb_Child__c.Parent__c.getDescribe().isCascadeDelete());
