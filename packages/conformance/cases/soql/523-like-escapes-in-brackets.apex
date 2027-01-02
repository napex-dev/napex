// Which records an escaped underscore, percent sign or backslash finds in a query in brackets (#346).
Savepoint sp = Database.setSavepoint();
List<String> names = new List<String>{ 'Sb a_b', 'Sb aXb', 'Sb a%b', 'Sb a\\b', 'Sb a\\_b', 'Sb ab', 'Sb a\\\\b', 'Sb a\\Xb', 'Sb a\\%b' };
List<Account> made = new List<Account>();
for (Integer i = 0; i < names.size(); i++) made.add(new Account(Name = names[i], AccountNumber = String.valueOf(i + 1)));
insert made;
for (Account a : made) System.debug(a.AccountNumber + ' [' + a.Name + ']');
String keys(List<SObject> rows) {
    String found = '';
    for (SObject row : rows) found += (String) row.get('AccountNumber');
    return '{' + found + '}';
}

System.debug('Name LIKE \'Sb a_b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a_b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb a\\_b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\_b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'SB A\\_B\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'SB A\_B' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb a%b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a%b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb a\\%b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\%b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb a\\_%\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\_%' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb%\\_b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb%\_b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb a\\\\b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\\b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb a\\\\_b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\\_b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb a\\\\\\_b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\\\_b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb a\\\\%b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\\%b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb a\\\\\\%b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\\\%b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb a\\\\\\\\b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\\\\b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb a\\\\\\\\_b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\\\\_b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb a\\\\Xb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\\Xb' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name = \'Sb a\\\\b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\\b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name = \'Sb a\\\\_b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\\_b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name IN (\'Sb a\\\\b\')' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name IN ('Sb a\\b') AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('(NOT Name LIKE \'Sb a\\_b\')' + ' ' + keys([SELECT AccountNumber FROM Account WHERE (NOT Name LIKE 'Sb a\_b') AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('(NOT Name LIKE \'Sb a\\%b\')' + ' ' + keys([SELECT AccountNumber FROM Account WHERE (NOT Name LIKE 'Sb a\%b') AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
Database.rollback(sp);
