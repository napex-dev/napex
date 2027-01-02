// The same escapes in the text of Database.query: what each finds, and what is no escape (#346).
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

void ask(String condition) {
    try {
        System.debug(condition + ' ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE ' + condition + ' AND Name LIKE \'Sb%\' ORDER BY AccountNumber')));
    } catch (Exception e) {
        System.debug(condition + ' ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
ask('Name LIKE \'Sb a_b\'');
ask('Name LIKE \'Sb a\\_b\'');
ask('Name LIKE \'SB A\\_B\'');
ask('Name LIKE \'Sb a%b\'');
ask('Name LIKE \'Sb a\\%b\'');
ask('Name LIKE \'Sb a\\_%\'');
ask('Name LIKE \'Sb%\\_b\'');
ask('Name LIKE \'Sb a\\\\b\'');
ask('Name LIKE \'Sb a\\\\_b\'');
ask('Name LIKE \'Sb a\\\\\\_b\'');
ask('Name LIKE \'Sb a\\\\%b\'');
ask('Name LIKE \'Sb a\\\\\\%b\'');
ask('Name LIKE \'Sb a\\\\\\\\b\'');
ask('Name LIKE \'Sb a\\\\\\\\_b\'');
ask('Name LIKE \'Sb a\\\\Xb\'');
ask('Name LIKE \'Sb a\\qb\'');
ask('Name LIKE \'Sb a\\Xb\'');
ask('Name LIKE \'Sb a\\ b\'');
ask('Name LIKE \'Sb ab\\\\\'');
ask('Name LIKE \'Sb ab\\\'');
ask('Name LIKE \'Sb a\\\\\\qb\'');
ask('Name LIKE \'Sb a\\nb\'');
ask('Name LIKE \'Sb a\\"b\'');
ask('Name LIKE \'Sb a\\\'b\'');
ask('Name LIKE \'Sb a\\u0058b\'');
ask('Name LIKE \'Sb a\\N_\'');
ask('Name LIKE \'Sb a\\*b\'');
ask('Name = \'Sb a\\_b\'');
ask('Name = \'Sb a\\%b\'');
ask('Name = \'Sb a\\\\b\'');
ask('Name = \'Sb a\\\\_b\'');
ask('Name = \'Sb a\\qb\'');
ask('Name != \'Sb a\\_b\'');
ask('Name IN (\'Sb a\\%b\')');
ask('(NOT Name LIKE \'Sb a\\_b\')');
Database.rollback(sp);
