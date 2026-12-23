insert new Account(Name = 'A', Type = 'Customer - Direct');
System.debug([SELECT Name FROM Account ORDER BY toLabel(Type)].size());
