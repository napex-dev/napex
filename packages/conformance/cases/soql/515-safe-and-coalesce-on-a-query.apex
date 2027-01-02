String none = 'Sb345 none';
String one = 'Sb345 one';
String two = 'Sb345 two';
String seen = '';
Account fallback() { seen += 'F'; return new Account(Name = 'fallback'); }
String take(Account a) { return a == null ? 'null' : a.Name; }
Account returned(String n) { return [SELECT Name FROM Account WHERE Name = :n] ?? new Account(Name = 'fallback'); }
String returnedName(String n) { return [SELECT Name FROM Account WHERE Name = :n]?.Name; }
Account passed(String n) { return [SELECT Name FROM Account WHERE Name = :n]; }
String dynamicText(String n) { return 'SELECT Name FROM Account WHERE Name = \'' + n + '\''; }
Account dynamicReturned(String n) { return Database.query(dynamicText(n)); }
void show(String label, Exception e) { System.debug(label + ' ! ' + e.getTypeName() + ': ' + e.getMessage()); }
Savepoint sp = Database.setSavepoint();
insert new List<Account>{ new Account(Name = one), new Account(Name = two), new Account(Name = two) };
for (String n : new List<String>{ none, one, two }) {
    System.debug('== ' + n);
    try { String s = [SELECT Name FROM Account WHERE Name = :n]?.Name; System.debug('safe assign ' + s); } catch (Exception e) { show('safe assign', e); }
    try { String s; s = [SELECT Name FROM Account WHERE Name = :n]?.Name; System.debug('safe reassign ' + s); } catch (Exception e) { show('safe reassign', e); }
    try { System.debug('safe argument ' + String.valueOf([SELECT Name FROM Account WHERE Name = :n]?.Name)); } catch (Exception e) { show('safe argument', e); }
    try { System.debug([SELECT Name FROM Account WHERE Name = :n]?.Name); } catch (Exception e) { show('safe debug', e); }
    try { System.debug('safe return ' + returnedName(n)); } catch (Exception e) { show('safe return', e); }
    try { System.debug('safe compare ' + ([SELECT Name FROM Account WHERE Name = :n]?.Name == null)); } catch (Exception e) { show('safe compare', e); }
    try { Id i = [SELECT Id FROM Account WHERE Name = :n]?.Id; System.debug('safe id ' + (i != null)); } catch (Exception e) { show('safe id', e); }
    try { System.debug('safe parent ' + [SELECT Parent.Name FROM Account WHERE Name = :n]?.Parent.Name); } catch (Exception e) { show('safe parent', e); }
    try { System.debug('safe parent safe ' + [SELECT Parent.Name FROM Account WHERE Name = :n]?.Parent?.Name); } catch (Exception e) { show('safe parent safe', e); }
    try { System.debug('safe length ' + [SELECT Name FROM Account WHERE Name = :n]?.Name.length()); } catch (Exception e) { show('safe length', e); }
    try { System.debug('safe then coalesce ' + ([SELECT Name FROM Account WHERE Name = :n]?.Name ?? 'fallback')); } catch (Exception e) { show('safe then coalesce', e); }
    try { System.debug('no operator ' + [SELECT Name FROM Account WHERE Name = :n].Name); } catch (Exception e) { show('no operator', e); }
    seen = '';
    try { Account a = [SELECT Name FROM Account WHERE Name = :n] ?? fallback(); System.debug('coalesce assign ' + a?.Name); } catch (Exception e) { show('coalesce assign', e); }
    System.debug('fallback ran ' + seen);
    try { Account a = [SELECT Name FROM Account WHERE Name = :n] ?? null; System.debug('coalesce null ' + a?.Name); } catch (Exception e) { show('coalesce null', e); }
    try { Account a; a = [SELECT Name FROM Account WHERE Name = :n] ?? fallback(); System.debug('coalesce reassign ' + a.Name); } catch (Exception e) { show('coalesce reassign', e); }
    try { SObject a = [SELECT Name FROM Account WHERE Name = :n] ?? fallback(); System.debug('coalesce sobject ' + a.get('Name')); } catch (Exception e) { show('coalesce sobject', e); }
    try { System.debug('coalesce argument ' + take([SELECT Name FROM Account WHERE Name = :n] ?? fallback())); } catch (Exception e) { show('coalesce argument', e); }
    try { System.debug('coalesce return ' + returned(n).Name); } catch (Exception e) { show('coalesce return', e); }
    try { System.debug('coalesce chain ' + ([SELECT Name FROM Account WHERE Name = :n] ?? fallback()).Name); } catch (Exception e) { show('coalesce chain', e); }
    try { Account a = [SELECT Name FROM Account WHERE Name = :n] ?? [SELECT Name FROM Account WHERE Name = :none] ?? fallback(); System.debug('coalesce twice ' + a.Name); } catch (Exception e) { show('coalesce twice', e); }
    try { Account a = [SELECT Name FROM Account WHERE Name = :none] ?? [SELECT Name FROM Account WHERE Name = :n]; System.debug('query on the right ' + a?.Name); } catch (Exception e) { show('query on the right', e); }
    Account nothing;
    try { Account a = nothing ?? [SELECT Name FROM Account WHERE Name = :n]; System.debug('record then query ' + a?.Name); } catch (Exception e) { show('record then query', e); }
    try { System.debug('plain argument ' + take([SELECT Name FROM Account WHERE Name = :n])); } catch (Exception e) { show('plain argument', e); }
    try { System.debug('plain return ' + passed(n)?.Name); } catch (Exception e) { show('plain return', e); }
    try { Account a = Database.query(dynamicText(n)); System.debug('dynamic assign ' + a?.Name); } catch (Exception e) { show('dynamic assign', e); }
    try { System.debug('dynamic return ' + dynamicReturned(n)?.Name); } catch (Exception e) { show('dynamic return', e); }
}
System.debug('== aggregate');
try { System.debug('no group size ' + [SELECT Name, COUNT(Id) total FROM Account WHERE Name = :none GROUP BY Name]?.size()); } catch (Exception e) { show('no group size', e); }
try { AggregateResult r = [SELECT Name, COUNT(Id) total FROM Account WHERE Name = :none GROUP BY Name] ?? null; System.debug('no group coalesce ' + r); } catch (Exception e) { show('no group coalesce', e); }
Database.rollback(sp);
