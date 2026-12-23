insert new Account(Name = 'A', Type = 'Customer - Direct');
System.debug([SELECT Name FROM Account WHERE toLabel(Type) IN ('Customer - Direct', 'x')].size());
