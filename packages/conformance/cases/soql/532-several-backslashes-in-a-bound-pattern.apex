// Bound LIKE patterns with three, four and five backslashes, before a letter and at the end (#346).
Savepoint sp = Database.setSavepoint();
List<String> names = new List<String>{ 'Sb a\\b', 'Sb a\\\\b', 'Sb a\\\\\\b', 'Sb c\\', 'Sb c\\\\', 'Sb c\\\\\\' };
List<Account> made = new List<Account>();
for (Integer i = 0; i < names.size(); i++) made.add(new Account(Name = names[i], AccountNumber = String.valueOf(i + 1)));
insert made;
for (String p : new List<String>{ 'Sb a\\b', 'Sb a\\\\b', 'Sb a\\\\\\b', 'Sb a\\\\\\\\b', 'Sb a\\\\\\\\\\b', 'Sb c\\\\\\\\' }) {
    String found = '';
    for (Account a : [SELECT AccountNumber FROM Account WHERE Name LIKE :p ORDER BY AccountNumber]) found += a.AccountNumber;
    System.debug(p + ' {' + found + '}');
}
Database.rollback(sp);
