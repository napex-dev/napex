// The same escapes in a bound value, for LIKE, = and IN, in brackets and in text (#346).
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

String attempt(String how, String p) {
    try {
        List<String> ps = new List<String>{ p };
        if (how == 'like') return keys([SELECT AccountNumber FROM Account WHERE Name LIKE :p AND Name LIKE 'Sb%' ORDER BY AccountNumber]);
        if (how == '=') return keys([SELECT AccountNumber FROM Account WHERE Name = :p ORDER BY AccountNumber]);
        if (how == 'in') return keys([SELECT AccountNumber FROM Account WHERE Name IN :ps ORDER BY AccountNumber]);
        if (how == 'query') return keys(Database.query('SELECT AccountNumber FROM Account WHERE Name LIKE :p AND Name LIKE \'Sb%\' ORDER BY AccountNumber'));
        return keys(Database.queryWithBinds('SELECT AccountNumber FROM Account WHERE Name LIKE :v AND Name LIKE \'Sb%\' ORDER BY AccountNumber', new Map<String, Object>{ 'v' => p }, AccessLevel.USER_MODE));
    } catch (Exception e) {
        return e.getTypeName() + ': ' + e.getMessage();
    }
}
for (String p : new List<String>{ 'Sb a_b', 'Sb a\\_b', 'Sb a%b', 'Sb a\\%b', 'Sb a\\b', 'Sb a\\\\b', 'Sb a\\\\_b', 'Sb a\\\\\\_b', 'Sb a\\\\%b', 'Sb a\\\\\\%b', 'Sb a\\\\\\\\b', 'Sb a\\qb', 'Sb a\\Xb', 'Sb a\\nb', 'Sb ab\\', 'Sb a%\\\\', '\\', '\\_', '%\\_%', '%\\\\%' }) {
    System.debug('[' + p + '] like ' + attempt('like', p) + ' query ' + attempt('query', p) + ' withBinds ' + attempt('withBinds', p) + ' = ' + attempt('=', p) + ' in ' + attempt('in', p));
}
Database.rollback(sp);
