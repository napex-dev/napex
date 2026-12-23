Schema.SObjectField f = Account.SObjectType.fields.Name;
System.debug('1 ' + f);
System.debug('2 ' + (f == Account.Name));
System.debug('3 ' + Sb_Parent__c.SObjectType.fields.Tier__c);
System.debug('4 ' + f.getDescribe().getName());
