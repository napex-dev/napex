Account a = new Account();
System.debug(a.getSObjectType());
SObject s = new Contact();
System.debug(s.getSObjectType() == Contact.SObjectType);
