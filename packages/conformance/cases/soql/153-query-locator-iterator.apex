// Database.QueryLocator.iterator(): hasNext and next over the rows, the type it returns, and what next says at the end.
List<String> out = new List<String>();
insert new List<Account>{ new Account(Name = 'ql1'), new Account(Name = 'ql2') };
Database.QueryLocator ql = Database.getQueryLocator('SELECT Id, Name FROM Account ORDER BY Name');
Database.QueryLocatorIterator it = ql.iterator();
out.add('has next ' + it.hasNext());
Account a = (Account) it.next();
out.add('first ' + a.Name);
out.add('has next again ' + it.hasNext());
out.add('second ' + ((Account) it.next()).Name);
out.add('has next at the end ' + it.hasNext());
try { it.next(); out.add('next past the end ok'); } catch (Exception e) { out.add('next past the end ' + e.getTypeName() + ' ' + e.getMessage()); }
Database.QueryLocator empty = Database.getQueryLocator('SELECT Id FROM Account WHERE Name = \'nothing\'');
out.add('empty has next ' + empty.iterator().hasNext());
out.add('size ' + ql.getQuery());
Database.QueryLocatorIterator again = ql.iterator();
out.add('fresh iterator ' + again.hasNext());
for (String s : out) System.debug(s);
