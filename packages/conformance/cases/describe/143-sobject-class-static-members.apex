System.debug('1 ' + Schema.Account.SObjectType);
System.debug('2 ' + Schema.Account.getSObjectType());
System.debug('3 ' + Account.getSObjectType());
System.debug('4 ' + (Account.getSObjectType() == Schema.Account.SObjectType));
System.debug('5 ' + (new Account().getSObjectType() == Schema.Account.getSObjectType()));
System.debug('6 ' + Schema.Account.sObjectType.getDescribe().getName());
