// The same bracket queries in a deployed class and in anonymous Apex (#346).
Savepoint sp = Database.setSavepoint();
List<String> names = new List<String>{ 'Sb a_b', 'Sb aXb', 'Sb a%b', 'Sb a\\b', 'Sb a\\_b', 'Sb a\\\\b', 'Sb a\'b', 'Sb a\nb', 'Sb a"b', 'Sb a\tb' };
List<Account> made = new List<Account>();
for (Integer i = 0; i < names.size(); i++) made.add(new Account(Name = names[i], AccountNumber = String.valueOf(i + 1)));
insert made;
for (Account a : made) System.debug(a.AccountNumber + ' [' + a.Name + ']');
String keys(List<Account> rows) {
    String found = '';
    for (Account row : rows) found += row.AccountNumber + ',';
    return '{' + found + '}';
}
System.debug('class');
Sb_EscLikeProbe.ask();
System.debug('anonymous');
System.debug('Name LIKE \'Sb a\\_b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\_b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb a\\%b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\%b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb a\\\\b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\\b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb a\\\\_b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\\_b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb a\\\'b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\'b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb a\\nb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\nb' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb a\\Nb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\Nb' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb a\\tb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\tb' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb a\\"b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\"b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb a\\u005Fb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\u005Fb' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb a\\\\\\\'b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\\\'b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name LIKE \'Sb%\\_b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb%\_b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name = \'Sb a\\\\b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\\b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name = \'Sb a\\\'b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\'b' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name = \'Sb a\\nb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\nb' AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
System.debug('Name IN (\'Sb a\\\\b\')' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name IN ('Sb a\\b') AND Name LIKE 'Sb%' ORDER BY AccountNumber]));
Database.rollback(sp);
