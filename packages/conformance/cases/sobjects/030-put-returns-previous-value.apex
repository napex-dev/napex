SObject s = new Account(Name = 'a');
System.debug(s.put('Name', 'b'));
System.debug(s.put('Description', 'd'));
System.debug(s);
