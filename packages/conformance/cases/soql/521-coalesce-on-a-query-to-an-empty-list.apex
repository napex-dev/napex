// A query ?? an empty list, assigned to a record and passed where a record is wanted.
String none = 'Sb345 none';
String one = 'Sb345 one';
String two = 'Sb345 two';
String take(Account a) { return a == null ? 'null' : a.Name; }
void show(String label, Exception e) { System.debug(label + ' ! ' + e.getTypeName() + ': ' + e.getMessage()); }
Savepoint sp = Database.setSavepoint();
insert new List<Account>{ new Account(Name = one), new Account(Name = two), new Account(Name = two) };
for (String n : new List<String>{ none, one, two }) {
    String text = 'SELECT Name FROM Account WHERE Name = \'' + n + '\'';
    System.debug('== ' + n);
    try { Account a = [SELECT Name FROM Account WHERE Name = :n] ?? new List<Account>(); System.debug('brackets ' + (a == null ? 'null' : a.Name)); } catch (Exception e) { show('brackets', e); }
    try { Account a = Database.query(text) ?? new List<Account>(); System.debug('dynamic ' + (a == null ? 'null' : a.Name)); } catch (Exception e) { show('dynamic', e); }
    try { System.debug('argument ' + take([SELECT Name FROM Account WHERE Name = :n] ?? new List<Account>())); } catch (Exception e) { show('argument', e); }
}
Database.rollback(sp);
