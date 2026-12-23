insert new List<Account>{ new Account(Name = 'g1'), new Account(Name = 'g1'), new Account(Name = 'g1'), new Account(Name = 'g2') };
Integer q0 = Limits.getQueries();
Integer r0 = Limits.getQueryRows();
List<AggregateResult> ar = [SELECT Name, COUNT(Id) c FROM Account WHERE Name LIKE 'g%' GROUP BY Name];
System.debug('grouped: queries=' + (Limits.getQueries() - q0) + ' rows=' + (Limits.getQueryRows() - r0) + ' groups=' + ar.size());
q0 = Limits.getQueries(); r0 = Limits.getQueryRows();
ar = [SELECT COUNT(Id) c FROM Account WHERE Name LIKE 'g%'];
System.debug('ungrouped aggregate: queries=' + (Limits.getQueries() - q0) + ' rows=' + (Limits.getQueryRows() - r0));
