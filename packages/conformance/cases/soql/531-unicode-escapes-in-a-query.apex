// What \u005C, \u0027, \u005F and \u0025 stand for in a query, in brackets and in its text (#346).
Savepoint sp = Database.setSavepoint();
List<String> names = new List<String>{ 'Sb ab', 'Sb a\\b', 'Sb a\\\\b', 'Sb a_b', 'Sb aXb', 'Sb a%b', 'Sb a\\_b', 'Sb a\\\\_b', 'Sb a\\%b', 'Sb a\'b', 'Sb a\\\'b', 'Sb a\\qb', 'Sb au005Cb', 'Sb a\\u005Cb' };
List<Account> made = new List<Account>();
for (Integer i = 0; i < names.size(); i++) made.add(new Account(Name = names[i], Site = names[i], AccountNumber = String.valueOf(i + 1)));
for (Database.SaveResult r : Database.insert(made, false)) if (!r.isSuccess()) System.debug(r.getErrors()[0].getMessage());
String keys(List<SObject> rows) {
    List<Integer> found = new List<Integer>();
    for (SObject row : rows) found.add(Integer.valueOf(row.get('AccountNumber')));
    found.sort();
    return '{' + String.join(found, ',') + '}';
}
void ask(String condition) {
    try {
        System.debug('text ' + condition + ' ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE ' + condition + ' AND Name LIKE \'Sb%\'')));
    } catch (Exception e) {
        System.debug('text ' + condition + ' ' + e.getTypeName() + ': ' + e.getMessage());
    }
}

System.debug('brackets Name LIKE \'Sb a\\u005Cb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\u005Cb' AND Name LIKE 'Sb%']));
ask('Name LIKE \'Sb a\\u005Cb\'');
System.debug('brackets Name = \'Sb a\\u005Cb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\u005Cb' AND Name LIKE 'Sb%']));
ask('Name = \'Sb a\\u005Cb\'');
System.debug('brackets Name LIKE \'Sb a\\u005C_b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\u005C_b' AND Name LIKE 'Sb%']));
ask('Name LIKE \'Sb a\\u005C_b\'');
System.debug('brackets Name = \'Sb a\\u005C_b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\u005C_b' AND Name LIKE 'Sb%']));
ask('Name = \'Sb a\\u005C_b\'');
System.debug('brackets Name LIKE \'Sb a\\u005C%b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\u005C%b' AND Name LIKE 'Sb%']));
ask('Name LIKE \'Sb a\\u005C%b\'');
System.debug('brackets Name = \'Sb a\\u005C%b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\u005C%b' AND Name LIKE 'Sb%']));
ask('Name = \'Sb a\\u005C%b\'');
System.debug('brackets Name LIKE \'Sb a\\u005C\\u005Cb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\u005C\u005Cb' AND Name LIKE 'Sb%']));
ask('Name LIKE \'Sb a\\u005C\\u005Cb\'');
System.debug('brackets Name = \'Sb a\\u005C\\u005Cb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\u005C\u005Cb' AND Name LIKE 'Sb%']));
ask('Name = \'Sb a\\u005C\\u005Cb\'');
System.debug('brackets Name LIKE \'Sb a\\u005C\\u005C_b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\u005C\u005C_b' AND Name LIKE 'Sb%']));
ask('Name LIKE \'Sb a\\u005C\\u005C_b\'');
System.debug('brackets Name = \'Sb a\\u005C\\u005C_b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\u005C\u005C_b' AND Name LIKE 'Sb%']));
ask('Name = \'Sb a\\u005C\\u005C_b\'');
System.debug('brackets Name LIKE \'Sb a\\u005Cqb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\u005Cqb' AND Name LIKE 'Sb%']));
ask('Name LIKE \'Sb a\\u005Cqb\'');
System.debug('brackets Name = \'Sb a\\u005Cqb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\u005Cqb' AND Name LIKE 'Sb%']));
ask('Name = \'Sb a\\u005Cqb\'');
System.debug('brackets Name LIKE \'Sb a\\\\u005Cb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\\u005Cb' AND Name LIKE 'Sb%']));
ask('Name LIKE \'Sb a\\\\u005Cb\'');
System.debug('brackets Name = \'Sb a\\\\u005Cb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\\u005Cb' AND Name LIKE 'Sb%']));
ask('Name = \'Sb a\\\\u005Cb\'');
System.debug('brackets Name LIKE \'Sb a\\u005C\\\\b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\u005C\\b' AND Name LIKE 'Sb%']));
ask('Name LIKE \'Sb a\\u005C\\\\b\'');
System.debug('brackets Name = \'Sb a\\u005C\\\\b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\u005C\\b' AND Name LIKE 'Sb%']));
ask('Name = \'Sb a\\u005C\\\\b\'');
System.debug('brackets Name LIKE \'Sb a\\u0027b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\u0027b' AND Name LIKE 'Sb%']));
ask('Name LIKE \'Sb a\\u0027b\'');
System.debug('brackets Name = \'Sb a\\u0027b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\u0027b' AND Name LIKE 'Sb%']));
ask('Name = \'Sb a\\u0027b\'');
System.debug('brackets Name LIKE \'Sb a\\u005C\\u0027b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\u005C\u0027b' AND Name LIKE 'Sb%']));
ask('Name LIKE \'Sb a\\u005C\\u0027b\'');
System.debug('brackets Name = \'Sb a\\u005C\\u0027b\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\u005C\u0027b' AND Name LIKE 'Sb%']));
ask('Name = \'Sb a\\u005C\\u0027b\'');
System.debug('brackets Name LIKE \'Sb a_\\u005C\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a_\u005C' AND Name LIKE 'Sb%']));
ask('Name LIKE \'Sb a_\\u005C\'');
System.debug('brackets Name = \'Sb a_\\u005C\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a_\u005C' AND Name LIKE 'Sb%']));
ask('Name = \'Sb a_\\u005C\'');
System.debug('brackets Name LIKE \'Sb a\\u005F\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\u005F' AND Name LIKE 'Sb%']));
ask('Name LIKE \'Sb a\\u005F\'');
System.debug('brackets Name = \'Sb a\\u005F\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\u005F' AND Name LIKE 'Sb%']));
ask('Name = \'Sb a\\u005F\'');
System.debug('brackets Name LIKE \'Sb a\\u0025\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\u0025' AND Name LIKE 'Sb%']));
ask('Name LIKE \'Sb a\\u0025\'');
System.debug('brackets Name = \'Sb a\\u0025\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\u0025' AND Name LIKE 'Sb%']));
ask('Name = \'Sb a\\u0025\'');
ask('Name LIKE \'Sb a\\u005C\'b\'');
ask('Name = \'Sb a\\u005C\'b\'');
Database.rollback(sp);
