// A query ?? a list of one record, passed where a record is wanted.
String none = 'Sb345 none';
String one = 'Sb345 one';
String two = 'Sb345 two';
String take(Account a) { return a == null ? 'null' : a.Name; }
void show(String label, Exception e) { System.debug(label + ' ! ' + e.getTypeName() + ': ' + e.getMessage()); }
Savepoint sp = Database.setSavepoint();
insert new List<Account>{ new Account(Name = one), new Account(Name = two), new Account(Name = two) };
Account extra = new Account(Name = 'fallback');
for (String n : new List<String>{ none, one, two }) {
    String text = 'SELECT Name FROM Account WHERE Name = \'' + n + '\'';
    System.debug('== ' + n);
    try { System.debug('brackets ' + take([SELECT Name FROM Account WHERE Name = :n] ?? new List<Account>{ extra })); } catch (Exception e) { show('brackets', e); }
    try { System.debug('dynamic ' + take(Database.query(text) ?? new List<Account>{ extra })); } catch (Exception e) { show('dynamic', e); }
}
Database.rollback(sp);
