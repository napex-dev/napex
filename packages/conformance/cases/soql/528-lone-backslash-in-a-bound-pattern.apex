// A backslash in a bound pattern that escapes nothing: it stands for itself, or not (#346).
Savepoint sp = Database.setSavepoint();
List<String> names = new List<String>{ 'Sb c\\', 'Sb c\\\\', 'Sb c', 'Sb a\\qb', 'Sb aqb', 'Sb c\\d' };
List<Account> made = new List<Account>();
for (Integer i = 0; i < names.size(); i++) made.add(new Account(Name = names[i], AccountNumber = String.valueOf(i + 1)));
insert made;
for (Account a : made) System.debug(a.AccountNumber + ' [' + a.Name + ']');
for (String p : new List<String>{ 'Sb c\\', 'Sb c\\\\', 'Sb c%\\', 'Sb c_', 'Sb c\\%', 'Sb a\\qb', 'Sb a\\\\qb', '%\\', '%\\\\', '%\\\\%' }) {
    String found = '';
    for (Account a : [SELECT AccountNumber FROM Account WHERE Name LIKE :p ORDER BY AccountNumber]) found += a.AccountNumber;
    System.debug('[' + p + '] {' + found + '}');
}
Database.rollback(sp);
