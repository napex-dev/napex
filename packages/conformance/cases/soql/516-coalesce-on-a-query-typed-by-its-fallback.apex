String none = 'Sb345 none';
String one = 'Sb345 one';
String two = 'Sb345 two';
String seen = '';
Account fallback() { seen += 'F'; return new Account(Name = 'fallback'); }
String take(Account a) { return a == null ? 'null' : a.Name; }
String names(List<Account> rows) { if (rows == null) return 'null'; String all = '['; for (Account a : rows) all += a.Name + ';'; return all + ']'; }
void show(String label, Exception e) { System.debug(label + ' ! ' + e.getTypeName() + ': ' + e.getMessage()); }
Savepoint sp = Database.setSavepoint();
insert new List<Account>{ new Account(Name = one), new Account(Name = two), new Account(Name = two) };
Account missing;
for (String n : new List<String>{ none, one, two }) {
    String text = 'SELECT Name FROM Account WHERE Name = \'' + n + '\'';
    seen = '';
    System.debug('== ' + n);
    try {  System.debug('size ' + [SELECT Name FROM Account WHERE Name = :n]?.size()); } catch (Exception e) { show('size', e); }
    try {  System.debug('empty ' + [SELECT Name FROM Account WHERE Name = :n]?.isEmpty()); } catch (Exception e) { show('empty', e); }
    try { Account a = [SELECT Name FROM Account WHERE Name = :n]?.get(0); System.debug('get zero ' + a?.Name); } catch (Exception e) { show('get zero', e); }
    try { List<Account> a = [SELECT Name FROM Account WHERE Name = :n]?.clone(); System.debug('clone ' + a?.size()); } catch (Exception e) { show('clone', e); }
    try {  System.debug('object type ' + [SELECT Name FROM Account WHERE Name = :n]?.getSObjectType()); } catch (Exception e) { show('object type', e); }
    try { List<Account> a = [SELECT Name FROM Account WHERE Name = :n] ?? new List<Account>{ fallback() }; System.debug('list to list ' + names(a)); } catch (Exception e) { show('list to list', e); }
    try { Account a = [SELECT Name FROM Account WHERE Name = :n] ?? new List<Account>{ fallback() }; System.debug('record then list ' + a?.Name); } catch (Exception e) { show('record then list', e); }
    try { List<Account> a = [SELECT Name FROM Account WHERE Name = :n] ?? null; System.debug('null to list ' + names(a)); } catch (Exception e) { show('null to list', e); }
    try { List<Account> a = [SELECT Name FROM Account WHERE Name = :n] ?? [SELECT Name FROM Account WHERE Name = :one]; System.debug('both to list ' + names(a)); } catch (Exception e) { show('both to list', e); }
    try { Account a = [SELECT Name FROM Account WHERE Name = :n] ?? [SELECT Name FROM Account WHERE Name = :one]; System.debug('both to record ' + a?.Name); } catch (Exception e) { show('both to record', e); }
    try { Account a = [SELECT Name FROM Account WHERE Name = :n] ?? [SELECT Name FROM Account WHERE Name = :two]; System.debug('both to record two ' + a?.Name); } catch (Exception e) { show('both to record two', e); }
    try { Account a = [SELECT Name FROM Account WHERE Name = :n] ?? missing; System.debug('null fallback variable ' + a?.Name); } catch (Exception e) { show('null fallback variable', e); }
    try { String all = ''; for (Account a : [SELECT Name FROM Account WHERE Name = :n] ?? new List<Account>{ fallback() }) all += a.Name + ';'; System.debug('loop ' + all); } catch (Exception e) { show('loop', e); }
    try { Account a = Database.query(text) ?? fallback(); System.debug('dynamic record ' + a?.Name); } catch (Exception e) { show('dynamic record', e); }
    try { List<Account> a = Database.query(text) ?? new List<Account>{ fallback() }; System.debug('dynamic record to list ' + names(a)); } catch (Exception e) { show('dynamic record to list', e); }
    try { Account a = Database.query(text) ?? new List<Account>{ fallback() }; System.debug('dynamic list to record ' + a?.Name); } catch (Exception e) { show('dynamic list to record', e); }
    try { Account a = Database.query(text) ?? null; System.debug('dynamic null ' + a?.Name); } catch (Exception e) { show('dynamic null', e); }
    try {  System.debug('dynamic argument ' + take(Database.query(text) ?? fallback())); } catch (Exception e) { show('dynamic argument', e); }
    try {  System.debug('dynamic size ' + Database.query(text)?.size()); } catch (Exception e) { show('dynamic size', e); }
    try { Object a = Database.query(text)?.clone(); System.debug('dynamic clone ' + a != null); } catch (Exception e) { show('dynamic clone', e); }
    try { SObject a = Database.query(text)?.get(0); System.debug('dynamic get zero ' + a?.get('Name')); } catch (Exception e) { show('dynamic get zero', e); }
    System.debug('fallback ran ' + seen);
}
Database.rollback(sp);
