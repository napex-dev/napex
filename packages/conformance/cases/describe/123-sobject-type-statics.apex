// An SObject type name has static members: getSObjectType() (any case) and fields, with or without the Schema prefix.
System.debug('type ' + Sb_Parent__c.getSObjectType());
System.debug('lower case ' + Sb_Parent__c.getsobjecttype());
System.debug('same as SObjectType ' + (Sb_Parent__c.getSObjectType() == Sb_Parent__c.SObjectType));
System.debug('standard ' + Account.getSObjectType());
System.debug('describe ' + Account.getSObjectType().getDescribe().getName());
System.debug('fields label ' + Schema.Sb_Parent__c.fields.Score__c.getDescribe().getLabel());
System.debug('fields name ' + Sb_Parent__c.fields.Tier__c.getDescribe().getName());
System.debug('standard field ' + Schema.Account.fields.Name.getDescribe().getType());
System.debug('is a token ' + (Sb_Parent__c.fields.Tier__c == Sb_Parent__c.Tier__c));
