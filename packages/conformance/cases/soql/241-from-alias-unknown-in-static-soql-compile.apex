// A field qualified with a name that is not the alias does not compile in inline SOQL.
List<Account> rows = [SELECT b.Name FROM Account a];
