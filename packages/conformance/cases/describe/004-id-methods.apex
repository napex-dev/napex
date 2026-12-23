Id i = '001000000000001AAA';
System.debug(i.getSObjectType());
System.debug(i.getSObjectType() == Account.SObjectType);
System.debug(i.to15());
Id p = Id.valueOf('a01000000000042');
Sb_Parent__c sp = new Sb_Parent__c(Name = 'x');
insert sp;
System.debug(sp.Id.getSObjectType());
System.debug(Id.valueOf('003000000000001').getSObjectType().getDescribe().getName());
