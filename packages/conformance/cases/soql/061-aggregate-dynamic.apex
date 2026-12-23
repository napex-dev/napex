insert new List<Account>{
    new Account(Name = 'Agg Dy A', NumberOfEmployees = 10, Industry = 'Energy'),
    new Account(Name = 'Agg Dy B', NumberOfEmployees = 20, Industry = 'Energy'),
    new Account(Name = 'Agg Dy C', NumberOfEmployees = 40, Industry = 'Retail')
};
String prefix = 'Agg Dy %';
Integer minCount = 1;
Integer cap = 5;
System.debug('Database.query with binds');
List<SObject> rows = Database.query('SELECT Industry, COUNT(Id) c, SUM(NumberOfEmployees) s FROM Account WHERE Name LIKE :prefix GROUP BY Industry HAVING COUNT(Id) > :minCount ORDER BY Industry LIMIT :cap');
System.debug(rows.size());
for (SObject o : rows) {
    AggregateResult r = (AggregateResult) o;
    System.debug(r.get('Industry') + ' ' + r.get('c') + ' ' + r.get('s'));
}
System.debug('as List<AggregateResult>');
List<AggregateResult> typed = (List<AggregateResult>) Database.query('SELECT COUNT(Id) FROM Account WHERE Name LIKE :prefix');
System.debug(typed.size() + ' ' + typed[0].get('expr0'));
System.debug('queryWithBinds');
Map<String, Object> binds = new Map<String, Object>{ 'p' => 'Agg Dy %', 'n' => 0 };
List<AggregateResult> viaBinds = Database.queryWithBinds('SELECT Industry, MAX(NumberOfEmployees) hi FROM Account WHERE Name LIKE :p GROUP BY Industry HAVING COUNT(Id) > :n ORDER BY MAX(NumberOfEmployees) DESC', binds, AccessLevel.USER_MODE);
for (AggregateResult r : viaBinds) {
    System.debug(r.get('Industry') + ' ' + r.get('hi'));
}
System.debug('SObject view');
SObject so = viaBinds[0];
System.debug(so.get('hi'));
System.debug(so.getSObjectType());
System.debug(so instanceof AggregateResult);
System.debug('static query with binds');
List<AggregateResult> st = [SELECT Industry, COUNT(Id) c FROM Account WHERE Name LIKE :prefix GROUP BY Industry HAVING COUNT(Id) > :minCount];
System.debug(st.size());
Set<String> inds = new Set<String>{ 'Retail' };
AggregateResult one = [SELECT COUNT(Id) c, MIN(Name) n FROM Account WHERE Name LIKE :prefix AND Industry IN :inds];
System.debug(one.get('c') + ' ' + one.get('n'));
System.debug('countQuery');
System.debug(Database.countQuery('SELECT COUNT() FROM Account WHERE Name LIKE :prefix'));
System.debug('lowercase keywords');
AggregateResult lower = Database.query('select count(Id) c, sum(NumberOfEmployees) s from Account where Name like :prefix');
System.debug(lower.get('c') + ' ' + lower.get('s'));
System.debug(lower);
