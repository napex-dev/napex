insert new Account(Name = 'A', Type = 'Customer - Direct');
for (Account a : [SELECT Name, toLabel(Type) FROM Account]) System.debug(a.Name + ' ' + a.Type);
