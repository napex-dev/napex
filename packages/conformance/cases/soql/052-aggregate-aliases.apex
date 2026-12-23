insert new List<Account>{
    new Account(Name = 'Agg Al A', NumberOfEmployees = 10, Industry = 'Energy'),
    new Account(Name = 'Agg Al B', NumberOfEmployees = 20, Industry = 'Energy')
};
System.debug('default aliases count from the first unaliased aggregate');
AggregateResult r1 = [SELECT Industry, COUNT(Id), SUM(NumberOfEmployees) total, MAX(NumberOfEmployees), MIN(NumberOfEmployees) FROM Account WHERE Name LIKE 'Agg Al %' GROUP BY Industry];
System.debug(r1.get('Industry'));
System.debug(r1.get('expr0'));
System.debug(r1.get('total'));
System.debug(r1.get('expr1'));
System.debug(r1.get('expr2'));
System.debug(r1);
System.debug('populated fields');
Map<String, Object> m = r1.getPopulatedFieldsAsMap();
System.debug(m.size());
System.debug(new List<String>(m.keySet()));
System.debug(m.get('total'));
System.debug(m.containsKey('expr0'));
System.debug(m.containsKey('EXPR0'));
System.debug('alias case');
System.debug(r1.get('TOTAL'));
System.debug(r1.get('INDUSTRY'));
System.debug('alias on group field value');
AggregateResult r2 = [SELECT COUNT(Id) n FROM Account WHERE Name LIKE 'Agg Al %'];
System.debug(r2.get('n'));
System.debug(r2);
System.debug('alias same as field');
AggregateResult r3 = [SELECT COUNT(Id) Name FROM Account WHERE Name LIKE 'Agg Al %'];
System.debug(r3.get('Name'));
System.debug('missing alias');
try {
    System.debug(r1.get('nope'));
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
try {
    System.debug(r1.get('expr9'));
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
try {
    String nul = null;
    System.debug(r1.get(nul));
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
System.debug('typed access');
Decimal t = (Decimal) r1.get('total');
Integer n = (Integer) r1.get('expr0');
System.debug(t + ' ' + n);
Object o = r1.get('expr1');
System.debug(o);
System.debug('unaliased group by function in alias');
AggregateResult r4 = [SELECT Industry ind, COUNT(Id) FROM Account WHERE Name LIKE 'Agg Al %' GROUP BY Industry];
System.debug(r4.get('ind'));
System.debug(r4.get('expr0'));
try {
    System.debug(r4.get('Industry'));
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
System.debug(r4);
