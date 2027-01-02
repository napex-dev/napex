// LIKE and NOT LIKE a list or set of several, one, no and null patterns, in brackets and in Database.query (#360).
Savepoint sp = Database.setSavepoint();
List<String> sites = new List<String>{ 'apple', 'banana', 'Cherry pie', null, 'null' };
List<Account> made = new List<Account>();
for (Integer i = 0; i < sites.size(); i++) made.add(new Account(Name = 'Sb_list', Site = sites[i], AccountNumber = String.valueOf(i + 1)));
insert made;
String keys(List<SObject> rows) {
    String found = '';
    for (SObject row : rows) found += (String) row.get('AccountNumber');
    return '{' + found + '}';
}

String thrown(Exception e) {
    return e.getTypeName() + ': ' + e.getMessage();
}

String attempt(Integer how, List<String> ps, Set<String> ss) {
    try {
        if (how == 0) return keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_list' AND Site LIKE :ps ORDER BY AccountNumber]);
        if (how == 1) return keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_list' AND (NOT Site LIKE :ps) ORDER BY AccountNumber]);
        if (how == 2) return keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_list\' AND Site LIKE :ps ORDER BY AccountNumber'));
        if (how == 3) return keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_list\' AND (NOT Site LIKE :ps) ORDER BY AccountNumber'));
        if (how == 4) return keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_list' AND Site LIKE :ss ORDER BY AccountNumber]);
        if (how == 5) return keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_list' AND (NOT Site LIKE :ss) ORDER BY AccountNumber]);
        if (how == 6) return keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_list\' AND Site LIKE :ss ORDER BY AccountNumber'));
        return keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_list\' AND (NOT Site LIKE :ss) ORDER BY AccountNumber'));
    } catch (Exception e) {
        return thrown(e);
    }
}

void ask(String label, List<String> ps) {
    Set<String> ss = ps == null ? null : new Set<String>(ps);
    System.debug(label + ' list like ' + attempt(0, ps, ss) + ' not ' + attempt(1, ps, ss) + ' query like ' + attempt(2, ps, ss) + ' not ' + attempt(3, ps, ss));
    System.debug(label + ' set like ' + attempt(4, ps, ss) + ' not ' + attempt(5, ps, ss) + ' query like ' + attempt(6, ps, ss) + ' not ' + attempt(7, ps, ss));
}

ask('several', new List<String>{ 'APP%', '%an%', 'a%' });
ask('one', new List<String>{ 'b%' });
ask('none', new List<String>());
ask('null collection', null);
ask('{null}', new List<String>{ null });
ask('{null,b%}', new List<String>{ null, 'b%' });
ask('{b%,null}', new List<String>{ 'b%', null });
ask('{empty}', new List<String>{ '' });
ask('{empty,b%}', new List<String>{ '', 'b%' });
ask('{%}', new List<String>{ '%' });
ask('{null text}', new List<String>{ 'null' });
Database.rollback(sp);
