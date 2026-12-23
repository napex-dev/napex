// DescribeSObjectResult.isFeedEnabled: false for an object that does not track its feed.
System.debug('custom ' + Sb_Parent__c.SObjectType.getDescribe().isFeedEnabled());
System.debug('custom setting ' + Sb_Hier__c.SObjectType.getDescribe().isFeedEnabled());
System.debug('account ' + Account.SObjectType.getDescribe().isFeedEnabled());
System.debug('contact ' + Contact.SObjectType.getDescribe().isFeedEnabled());
System.debug('case ' + Case.SObjectType.getDescribe().isFeedEnabled());
System.debug('user ' + User.SObjectType.getDescribe().isFeedEnabled());
System.debug('event ' + Sb_Event__e.SObjectType.getDescribe().isFeedEnabled());
