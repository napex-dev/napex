String p = Account.SObjectType.getDescribe().getKeyPrefix();
Account a = new Account(Id = p + '000000000001');
System.debug(a.Id);
Account b = new Account(Id = p + '000000000001AAA');
System.debug(b.Id);
System.debug(a.Id == b.Id);
Id ci = '001000000000001';
System.debug(ci);
