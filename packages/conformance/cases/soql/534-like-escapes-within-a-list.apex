// Whether a pattern in a list follows the escapes of a single one (#360).
Savepoint sp = Database.setSavepoint();
List<String> names = new List<String>{ 'Sb a_b', 'Sb aXb', 'Sb a%b', 'Sb a\\b', 'Sb a\\_b', 'Sb ab' };
List<Account> made = new List<Account>();
for (Integer i = 0; i < names.size(); i++) made.add(new Account(Name = names[i], AccountNumber = String.valueOf(i + 1)));
insert made;
for (Account a : made) System.debug(a.AccountNumber + ' [' + a.Name + ']');
String keys(List<SObject> rows) {
    String found = '';
    for (SObject row : rows) found += (String) row.get('AccountNumber');
    return '{' + found + '}';
}

String attempt(Integer how, List<String> ps) {
    try {
        String p = ps[ps.size() - 1];
        if (how == 0) return keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb%' AND Name LIKE :p ORDER BY AccountNumber]);
        if (how == 1) return keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb%' AND Name LIKE :ps ORDER BY AccountNumber]);
        if (how == 2) return keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb%' AND (NOT Name LIKE :ps) ORDER BY AccountNumber]);
        return keys(Database.query('SELECT AccountNumber FROM Account WHERE Name LIKE \'Sb%\' AND Name LIKE :ps ORDER BY AccountNumber'));
    } catch (Exception e) {
        return e.getTypeName() + ': ' + e.getMessage();
    }
}

void ask(List<String> ps) {
    System.debug('[' + String.join(ps, '|') + '] single ' + attempt(0, ps) + ' list ' + attempt(1, ps) + ' not ' + attempt(2, ps) + ' query ' + attempt(3, ps));
}

for (String p : new List<String>{ 'Sb a_b', 'Sb a\\_b', 'Sb a%b', 'Sb a\\%b', 'Sb a\\b', 'Sb a\\\\b', 'Sb a\\\\_b', 'Sb a\\\\\\_b', 'Sb a\\qb', 'Sb ab\\', '\\' }) {
    ask(new List<String>{ p });
}
ask(new List<String>{ 'Sb a\\_b', 'Sb a\\%b' });
ask(new List<String>{ 'Sb a\\%b', 'Sb a\\_b' });
ask(new List<String>{ 'Sb ab\\', 'Sb ab' });
ask(new List<String>{ 'Sb ab', 'Sb ab\\' });
Database.rollback(sp);
