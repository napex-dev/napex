String none = 'Sb345 none';
List<Account> other = new List<Account>{ new Account(Name = 'fallback') };
List<Account> find(String n) { return [SELECT Name FROM Account WHERE Name = :n]; }
void show(String label, List<Account> rows) { System.debug(label + ' ' + (rows == null ? 'null' : String.valueOf(rows.size()))); }
String text = 'SELECT Name FROM Account WHERE Name = :none';
List<Account> held = [SELECT Name FROM Account WHERE Name = :none];
show('variable', held ?? other);
List<SObject> dynamicHeld = Database.query(text);
System.debug('dynamic variable ' + (dynamicHeld ?? other).size());
show('method', find(none) ?? other);
show('parentheses', ([SELECT Name FROM Account WHERE Name = :none]) ?? other);
show('with binds', Database.queryWithBinds('SELECT Name FROM Account WHERE Name = :name', new Map<String, Object>{ 'name' => none }, AccessLevel.USER_MODE) ?? other);
show('conditional', (none != null ? [SELECT Name FROM Account WHERE Name = :none] : null) ?? other);
show('new list', new List<Account>() ?? other);
