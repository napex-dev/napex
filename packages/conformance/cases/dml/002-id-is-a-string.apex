Account a = new Account(Name = 'Acme');
insert a;
Object o = a.Id;
System.debug(o instanceof String);
System.debug(o instanceof Id);
String s = a.Id;
System.debug(s == a.Id);
