SObject s = new Account(Name = 'x');
System.debug(s.get('Name'));
System.debug(s.get('name'));
s.put('Name', 'y');
System.debug(s);
System.debug(s.get('Description'));
