// `Type.getSObjectType()` as a static call on an object's name, with and without `Schema.` (dlrs: `Schema.LookupRollupSummary2__mdt.getSObjectType()`).
System.debug('custom ' + Sb_Parent__c.getSObjectType());
System.debug('custom schema ' + Schema.Sb_Parent__c.getSObjectType());
System.debug('standard ' + Account.getSObjectType());
System.debug('standard schema ' + Schema.Account.getSObjectType());
System.debug('mdt ' + Sb_Setting__mdt.getSObjectType());
System.debug('mdt schema ' + Schema.Sb_Setting__mdt.getSObjectType());
System.debug('mdt name ' + Schema.Sb_Setting__mdt.getSObjectType().getDescribe().getName());
System.debug('same token ' + (Sb_Setting__mdt.getSObjectType() == Sb_Setting__mdt.SObjectType));
System.debug('schema token ' + Schema.Sb_Setting__mdt.SObjectType);
